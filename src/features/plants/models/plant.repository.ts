import type { PhotoEntry, PhotoType, Plant, PlantProfileUpdate, PlantsRepository } from './plant.types';
import type { PlantReport } from './plant-report.types';

import { supabase } from '../../../shared/supabase/client';
import { unwrap } from '../../../shared/supabase/unwrap';
import { mapPlantProfileUpdateToRow, mapPlantRowToPlant, type SupabasePlantRow } from './plant.mappers';
import { SIGNED_URL_TTL_SECONDS, SignedUrlCache } from './signed-url-cache';

const PLANTS_TABLE = 'plants';
const PHOTOS_TABLE = 'photos';
const PLANT_PHOTOS_BUCKET = 'plant-photos';
const PHOTO_FILE_EXTENSION = 'jpg';

function buildPhotoStoragePath(plantId: string, photoId: string): string {
  return `${plantId}/${photoId}.${PHOTO_FILE_EXTENSION}`;
}

/** Обёртка над Date.now() — чтобы время бралось в одном месте. */
function now(): number {
  return Date.now();
}

/**
 * Бакет plant-photos приватный: фото открываются только по подписанным ссылкам,
 * а Storage выдаёт их лишь владельцу растения (см. миграцию private_plant_photos).
 * Колонка photos.image_url для показа больше не используется — только как признак,
 * что у записи есть файл.
 */
class SupabasePlantsRepository implements PlantsRepository {
  private readonly signedUrls = new SignedUrlCache();

  private async signPhotoUrls(rows: SupabasePlantRow[]): Promise<SupabasePlantRow[]> {
    const paths = rows.flatMap((row) =>
      row.photos.filter((photo) => photo.image_url).map((photo) => buildPhotoStoragePath(row.id, photo.id)),
    );
    const missing = paths.filter((path) => !this.signedUrls.get(path, now()));

    if (missing.length > 0) {
      const { data, error } = await supabase.storage
        .from(PLANT_PHOTOS_BUCKET)
        .createSignedUrls(missing, SIGNED_URL_TTL_SECONDS);
      // Без ссылок пропадут только картинки; список растений и задачи важнее.
      if (error) {
        console.error('Failed to sign plant photo URLs:', error);
      }
      for (const item of data ?? []) {
        if (item.path && item.signedUrl) {
          this.signedUrls.set(item.path, item.signedUrl, now());
        }
      }
    }

    return rows.map((row) => ({
      ...row,
      photos: row.photos.map((photo) =>
        photo.image_url
          ? { ...photo, image_url: this.signedUrls.get(buildPhotoStoragePath(row.id, photo.id), now()) ?? null }
          : photo,
      ),
    }));
  }

  async getAll(): Promise<Plant[]> {
    // Generated row types only know the DB's generic column types (photo_type: string,
    // analysis: Json, ...) -- narrowed here to the app's known-valid shapes (enforced by
    // DB check constraints / only ever written via the Gemini Zod schema).
    const rows = unwrap(
      await supabase.from(PLANTS_TABLE).select('*, photos(*)'),
    ) as unknown as SupabasePlantRow[];

    return (await this.signPhotoUrls(rows)).map(mapPlantRowToPlant);
  }

  async save(plant: Plant): Promise<Plant> {
    unwrap(await supabase.from(PLANTS_TABLE).insert({ id: plant.id, name: plant.name }));

    const savedPhotos: PhotoEntry[] = [];
    for (const photo of plant.photos) {
      savedPhotos.push(await this.addPhoto(plant.id, photo));
    }

    return { ...plant, photos: savedPhotos };
  }

  async addPhoto(plantId: string, photo: PhotoEntry): Promise<PhotoEntry> {
    const uploaded = photo.image ? await this.uploadPhotoImage(plantId, photo.id, photo.image) : undefined;

    unwrap(
      await supabase.from(PHOTOS_TABLE).insert({
        id: photo.id,
        plant_id: plantId,
        created_at: new Date(photo.createdAt).toISOString(),
        analysis: photo.analysis,
        embedding: photo.embedding ?? null,
        // В БД — путь в бакете, а не ссылка: подписанная ссылка истекает и несёт токен.
        image_url: uploaded?.path,
        photo_type: photo.type,
        note: photo.note ?? null,
      }),
    );

    return { ...photo, imageUrl: uploaded?.signedUrl };
  }

  async deletePhoto(plantId: string, photoId: string): Promise<void> {
    this.signedUrls.delete(buildPhotoStoragePath(plantId, photoId));
    unwrap(
      await supabase.storage.from(PLANT_PHOTOS_BUCKET).remove([buildPhotoStoragePath(plantId, photoId)]),
    );

    unwrap(await supabase.from(PHOTOS_TABLE).delete().eq('id', photoId));
  }

  async updatePhotoType(photoId: string, type: PhotoType): Promise<void> {
    unwrap(await supabase.from(PHOTOS_TABLE).update({ photo_type: type }).eq('id', photoId));
  }

  async updatePhotoAnalysis(photoId: string, analysis: PlantReport, embedding: number[] | null): Promise<void> {
    unwrap(await supabase.from(PHOTOS_TABLE).update({ analysis, embedding }).eq('id', photoId));
  }

  private async uploadPhotoImage(
    plantId: string,
    photoId: string,
    image: Blob,
  ): Promise<{ path: string; signedUrl: string }> {
    const storagePath = buildPhotoStoragePath(plantId, photoId);

    unwrap(
      await supabase.storage
        .from(PLANT_PHOTOS_BUCKET)
        .upload(storagePath, image, { contentType: image.type }),
    );

    const { data, error } = await supabase.storage
      .from(PLANT_PHOTOS_BUCKET)
      .createSignedUrl(storagePath, SIGNED_URL_TTL_SECONDS);
    if (error) {
      throw error;
    }
    this.signedUrls.set(storagePath, data.signedUrl, now());

    return { path: storagePath, signedUrl: data.signedUrl };
  }

  async setAvatarPhoto(plantId: string, photoId: string): Promise<void> {
    unwrap(await supabase.from(PHOTOS_TABLE).update({ is_avatar: false }).eq('plant_id', plantId));

    unwrap(await supabase.from(PHOTOS_TABLE).update({ is_avatar: true }).eq('id', photoId));
  }

  async updateProfile(plantId: string, update: PlantProfileUpdate): Promise<void> {
    const row = mapPlantProfileUpdateToRow(update);

    if (Object.keys(row).length === 0) {
      return;
    }

    unwrap(await supabase.from(PLANTS_TABLE).update(row).eq('id', plantId));
  }

  async deletePlant(plantId: string): Promise<void> {
    const { data: photos } = await supabase.from(PHOTOS_TABLE).select('id').eq('plant_id', plantId);
    const storagePaths = (photos ?? []).map((photo: { id: string }) =>
      buildPhotoStoragePath(plantId, photo.id),
    );

    if (storagePaths.length > 0) {
      await supabase.storage.from(PLANT_PHOTOS_BUCKET).remove(storagePaths);
    }

    unwrap(await supabase.from(PHOTOS_TABLE).delete().eq('plant_id', plantId));
    unwrap(await supabase.from('care_tasks').delete().eq('plant_id', plantId));
    unwrap(await supabase.from(PLANTS_TABLE).delete().eq('id', plantId));
  }
}

export const plantsRepository = new SupabasePlantsRepository();

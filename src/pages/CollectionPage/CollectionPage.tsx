import { useState } from 'react';
import { Plus } from 'lucide-react';
import PlantForm, { PhotoActionSheet, usePlantsContext } from '../../features/plants';
import { pluralizeRu } from '../../shared/helpers';
import { Header } from '../../shared/ui/components/Header/Header';

export const CollectionPage = () => {
  const { plants } = usePlantsContext();
  const [photoOpen, setPhotoOpen] = useState(false);
  const count = plants.length;

  return (
    <>
      <Header
        title="Растения"
        subtitle={count > 0 ? `${count} ${pluralizeRu(count, 'растение', 'растения', 'растений')}` : undefined}
        action={
          <button
            type="button"
            onClick={() => setPhotoOpen(true)}
            className="flex h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-accent px-4 text-button text-text-inverse"
          >
            <Plus size={18} /> Добавить
          </button>
        }
      />
      <PlantForm />
      <PhotoActionSheet open={photoOpen} onClose={() => setPhotoOpen(false)} />
    </>
  );
};

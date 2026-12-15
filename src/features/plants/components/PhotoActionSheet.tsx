import { type ChangeEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, ChevronRight, ImageIcon, Loader2, Plus, Stethoscope } from 'lucide-react';
import { BottomSheet } from '../../../shared/ui/components/BottomSheet/BottomSheet';
import { useAddPhoto } from '../hooks/useAddPhoto';
import { useAddPlant } from '../hooks/useAddPlant';
import { usePlantsContext } from '../hooks/usePlantsContext';
import { plantDisplayName, plantHealthBucket } from '../models/plant-display';
import { healthBucketToDotClassName, healthBucketToLabel } from '../models/report-status.mappers';

type Mode = 'check' | 'new';
type Step = 'choose' | 'pick' | 'tips' | 'working';

type Props = {
  open: boolean;
  onClose: () => void;
  /** Открыть сразу проверку этого растения (кнопка «Проверить по фото» в карточке). */
  plantId?: string;
};

const TIPS = [
  'Снимайте при дневном свете, без вспышки.',
  'Растение целиком, вместе с горшком.',
  'Если есть пятна или сухие листья — второе фото крупно.',
];

/**
 * Центральная кнопка «Фото»: один вход и для проверки здоровья растения, и для
 * добавления нового. Раньше «Добавить растение» сразу открывало выбор файла без
 * объяснений, а проверка жила только внутри карточки.
 */
export const PhotoActionSheet = (props: Props) => (
  // key: при смене предвыбранного растения состояние листа начинается заново.
  <PhotoActionSheetInner key={props.plantId ?? 'none'} {...props} />
);

const PhotoActionSheetInner = ({ open, onClose, plantId: presetPlantId }: Props) => {
  const navigate = useNavigate();
  const { plants } = usePlantsContext();
  const [mode, setMode] = useState<Mode | null>(presetPlantId ? 'check' : null);
  const [step, setStep] = useState<Step>(presetPlantId ? 'tips' : 'choose');
  const [plantId, setPlantId] = useState<string | null>(presetPlantId ?? null);
  const { addPhotoFromFile } = useAddPhoto(plantId ?? '');
  const { addPlantFromFile } = useAddPlant();

  const close = () => {
    setMode(presetPlantId ? 'check' : null);
    setStep(presetPlantId ? 'tips' : 'choose');
    setPlantId(presetPlantId ?? null);
    onClose();
  };

  const selectedPlant = plants.find((plant) => plant.id === plantId) ?? null;

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    setStep('working');
    try {
      if (mode === 'check' && plantId) {
        await addPhotoFromFile(file);
        close();
        void navigate(`/plant/${plantId}`);
      } else {
        const newId = await addPlantFromFile(file);
        close();
        void navigate(`/plant/${newId}`);
      }
    } catch {
      // Ошибку покажет общий обработчик мутаций; возвращаем пользователя к выбору фото.
      setStep('tips');
    }
  };

  const title =
    step === 'choose'
      ? 'Что сделаем?'
      : step === 'pick'
        ? 'Какое растение?'
        : mode === 'check' && selectedPlant
          ? `Снимаем: ${plantDisplayName(selectedPlant)}`
          : 'Снимаем новое растение';

  return (
    <BottomSheet open={open} onClose={step === 'working' ? () => undefined : close} labelledBy="photo-sheet-title">
      <div className="flex flex-col gap-3 pb-2">
        {step !== 'working' && (
          <h2 id="photo-sheet-title" className="text-h3 text-text-primary">
            {title}
          </h2>
        )}

        {step === 'choose' && (
          <>
            <button
              type="button"
              disabled={plants.length === 0}
              onClick={() => {
                setMode('check');
                setStep('pick');
              }}
              className="flex cursor-pointer items-center gap-3 rounded-2xl border border-surface-glass-border bg-bg-secondary p-4 text-left disabled:cursor-default disabled:opacity-50"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-glow text-accent">
                <Stethoscope size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-body font-semibold text-text-primary">Проверить растение</span>
                <span className="block text-body-sm text-text-muted">
                  Новое фото и обновлённый диагноз
                </span>
              </span>
              <ChevronRight size={18} className="text-text-muted" />
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('new');
                setStep('tips');
              }}
              className="flex cursor-pointer items-center gap-3 rounded-2xl border border-surface-glass-border bg-bg-secondary p-4 text-left"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-glow text-accent">
                <Plus size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-body font-semibold text-text-primary">Добавить новое</span>
                <span className="block text-body-sm text-text-muted">
                  Определим вид, здоровье и составим график ухода
                </span>
              </span>
              <ChevronRight size={18} className="text-text-muted" />
            </button>
          </>
        )}

        {step === 'pick' && (
          <div className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto">
            {plants.map((plant) => {
              const bucket = plantHealthBucket(plant);
              return (
                <button
                  key={plant.id}
                  type="button"
                  onClick={() => {
                    setPlantId(plant.id);
                    setStep('tips');
                  }}
                  className="flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-2xl border border-surface-glass-border bg-bg-secondary px-4 py-2 text-left"
                >
                  <span className="text-body font-semibold text-text-primary">{plantDisplayName(plant)}</span>
                  {bucket && (
                    <span className="flex shrink-0 items-center gap-1.5 text-body-sm text-text-secondary">
                      <span className={`size-2 rounded-full ${healthBucketToDotClassName(bucket)}`} />
                      {healthBucketToLabel(bucket)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {step === 'tips' && (
          <>
            <ol className="flex list-decimal flex-col gap-1.5 rounded-2xl border border-surface-glass-border bg-bg-secondary py-3 pr-4 pl-9 text-body text-text-secondary">
              {TIPS.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ol>
            <label className="flex h-13 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-accent text-body font-semibold text-text-inverse">
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(event) => void handleFile(event)}
                className="hidden"
              />
              <Camera size={18} /> Сделать снимок
            </label>
            <label className="flex h-13 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-surface-glass-border bg-bg-secondary text-body font-semibold text-text-primary">
              <input type="file" accept="image/*" onChange={(event) => void handleFile(event)} className="hidden" />
              <ImageIcon size={18} /> Выбрать из галереи
            </label>
          </>
        )}

        {step === 'working' && (
          <div role="status" className="flex flex-col items-center gap-3 py-10 text-center">
            <Loader2 size={40} className="animate-spin text-accent" />
            <p className="text-h4 text-text-primary">Смотрю на листья…</p>
            <p className="text-body-sm text-text-muted">Определяю вид и состояние. Обычно 10–20 секунд.</p>
          </div>
        )}
      </div>
    </BottomSheet>
  );
};

import type { ReactNode } from 'react';
import { Camera, MessageCircle } from 'lucide-react';
import type { Plant } from '../models/plant.types';
import { Badge } from '../../../shared/ui/components/Badge/Badge';
import { threatLevelToLabel, threatToVariant } from '../models/report-status.mappers';
import { RetryAnalysisBanner } from './RetryAnalysisBanner';

type Props = {
  plant: Plant;
  /** Блок задач ухода (CareTab) — встраивается между диагнозом и параметрами. */
  care: ReactNode;
  onAsk: () => void;
  onCheckPhoto: () => void;
};

/** «Состояние и уход»: бывшие вкладки «Обзор» и «Уход» на одном экране. */
export const PlantOverviewTab = ({ plant, care, onAsk, onCheckPhoto }: Props) => {
  const analysis = plant.photos[0]?.analysis;

  return (
    <div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onAsk}
          className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-surface-glass-border bg-bg-secondary text-button text-text-primary"
        >
          <MessageCircle size={18} /> Спросить
        </button>
        <button
          type="button"
          onClick={onCheckPhoto}
          className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent text-button text-text-inverse"
        >
          <Camera size={18} /> Проверить по фото
        </button>
      </div>

      {analysis && (
        <div className="mt-4 rounded-2xl border border-surface-glass-border bg-bg-secondary p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-h3 text-text-primary">Последний диагноз</p>
            {analysis.health.threatLevel && (
              <Badge variant={threatToVariant(analysis.health.threatLevel)}>
                Угроза: {threatLevelToLabel(analysis.health.threatLevel)}
              </Badge>
            )}
          </div>
          <p className="mt-3 text-body-sm font-semibold text-text-primary">
            {analysis.health.diagnosis}
          </p>
          <p className="mt-1 text-body-sm text-text-secondary">{analysis.health.description}</p>

          {analysis.actionPlan.urgentActions.length > 0 && (
            <div className="mt-3">
              <p className="text-caption font-semibold text-warn uppercase">Сделать сейчас</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-body-sm text-text-primary">
                {analysis.actionPlan.urgentActions.map((action) => (
                  <li key={action}>{action}</li>
                ))}
              </ul>
            </div>
          )}
          {analysis.actionPlan.prohibitions.length > 0 && (
            <div className="mt-3">
              <p className="text-caption font-semibold text-danger uppercase">Нельзя</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-body-sm text-text-primary">
                {analysis.actionPlan.prohibitions.map((prohibition) => (
                  <li key={prohibition}>{prohibition}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {!analysis && plant.photos[0] && (
        <RetryAnalysisBanner plant={plant} photo={plant.photos[0]} />
      )}

      <p className="mt-7 text-h3 text-text-primary">Уход</p>
      {care}

    </div>
  );
};

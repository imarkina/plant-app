import { useCareTasks } from '../hooks/useCareTasks';
import { CareTaskItem } from './CareTaskItem';
import { CarePassportSection } from './CarePassportSection';
import { createDefaultTasks } from '../models/care-tasks.helpers';
import type { CareTask } from '../models/care-tasks.model';
import type { PlantReport } from '../../plants/models/plant-report.types';
import { PhotoReminderSetup } from '../../../shared/ui/components/PhotoReminderSetup/PhotoReminderSetup';
import { Skeleton } from '../../../shared/ui/components/Skeleton/Skeleton';
import { emitToast } from '../../../shared/ui/toast/toastBus';

type Props = {
  plantId: string;
  carePassport: PlantReport['carePassport'] | undefined;
  onPhotoSelected: (task: CareTask, file: File) => void;
};

export const CareTab = ({ plantId, carePassport, onPhotoSelected }: Props) => {
  const { tasks, loading, markDone, addTask, setIntervalDays } = useCareTasks(plantId);

  const hasPhotoTask = tasks.some((t) => t.type === 'photo');

  const handleDone = (taskId: string) => {
    void markDone(taskId);
    emitToast('Отмечено', 'success');
  };

  const handleCreatePhotoReminder = (intervalDays: number) => {
    void addTask({
      id: crypto.randomUUID(),
      plantId,
      type: 'photo',
      intervalDays,
      // Первое напоминание должно прийти через полный интервал, а не сразу же.
      lastDoneAt: Date.now(),
    });
  };

  if (loading) {
    return (
      <div className="mt-6 flex flex-col gap-2.5">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="mt-6">
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-surface-glass-border bg-bg-secondary p-8 text-center">
          <p className="text-body-sm text-text-muted">Задачи ухода ещё не настроены</p>
          <button
            type="button"
            onClick={() => void createDefaultTasks(plantId, addTask, carePassport)}
            className="cursor-pointer rounded-xl bg-accent px-6 py-3 text-button text-text-inverse"
          >
            Создать план ухода
          </button>
        </div>
        <CarePassportSection carePassport={carePassport} />
      </div>
    );
  }

  return (
    <div className="mt-3">
      <div className="flex flex-col gap-2.5">
        {tasks.map((task) => (
          <CareTaskItem
            key={task.id}
            task={task}
            onDone={() => handleDone(task.id)}
            onPhotoSelected={onPhotoSelected}
            onIntervalChange={(days) => void setIntervalDays(task.id, days)}
          />
        ))}
      </div>
      {!hasPhotoTask && (
        <div className="mt-3">
          <PhotoReminderSetup onCreate={handleCreatePhotoReminder} />
        </div>
      )}
      <CarePassportSection carePassport={carePassport} />
    </div>
  );
};

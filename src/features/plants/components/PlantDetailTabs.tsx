import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PhotoActionSheet } from './PhotoActionSheet';
import type { Plant } from '../models/plant.types';
import { useAddPhoto } from '../hooks/useAddPhoto';
import { useCareTasks } from '../../care-tasks/hooks/useCareTasks';
import { useLocations } from '../../locations/hooks/useLocations';
import { lightLevelLabel } from '../../locations';
import { Tabs } from '../../../shared/ui/components/Tabs/Tabs';
import { PlantHero } from './PlantHero';
import { PlantOverviewTab } from './PlantOverviewTab';
import { PlantTimelineView } from './PlantTimelineView';
import { PlantSettingsTab } from './PlantSettingsTab';
import { CareTab } from '../../care-tasks';
import type { CareTask } from '../../care-tasks';
import { Confetti } from '../../../shared/ui/components/Confetti/Confetti';
import { Toast } from '../../../shared/ui/components/Toast/Toast';
import { useToast } from '../../../shared/ui/hooks/useToast';

const PLANT_DETAIL_TABS = [
  { id: 'overview', label: 'Состояние' },
  { id: 'album', label: 'Фото' },
  { id: 'settings', label: 'Настройки' },
];

type Props = {
  plant: Plant;
};

export const PlantDetailTabs = ({ plant }: Props) => {
  const [activeTab, setActiveTab] = useState('overview');
  const { addPhotoFromFile } = useAddPhoto(plant.id);
  const { markDone } = useCareTasks(plant.id);
  const { locations } = useLocations();
  const { message: toast, type: toastType, showToast } = useToast();
  const [celebrate, setCelebrate] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const navigate = useNavigate();

  const location = locations.find((l) => l.id === plant.locationId);

  const handlePhotoSelected = async (task: CareTask, file: File) => {
    await addPhotoFromFile(file);
    await markDone(task.id);
    setCelebrate(true);
    showToast('Фото добавлено');
  };

  return (
    <>
      <PlantHero
        plant={plant}
        roomName={location?.name ?? null}
        lightLabel={lightLevelLabel(location?.lightLevel ?? null)}
        onOpenSettings={() => setActiveTab('settings')}
      />

      <Tabs tabs={PLANT_DETAIL_TABS} active={activeTab} onChange={setActiveTab} />

      {activeTab === 'overview' && (
        <PlantOverviewTab
          plant={plant}
          onAsk={() => void navigate(`/chat?plant=${plant.id}`)}
          onCheckPhoto={() => setPhotoOpen(true)}
          care={
            <CareTab
              plantId={plant.id}
              carePassport={plant.photos[0]?.analysis?.carePassport}
              onPhotoSelected={(task, file) => void handlePhotoSelected(task, file)}
            />
          }
        />
      )}
      {activeTab === 'album' && (
        <div className="mt-6">
          <PlantTimelineView plant={plant} />
        </div>
      )}
      {activeTab === 'settings' && <PlantSettingsTab plant={plant} />}

      <PhotoActionSheet open={photoOpen} plantId={plant.id} onClose={() => setPhotoOpen(false)} />
      <Confetti active={celebrate} onDone={() => setCelebrate(false)} />
      <Toast message={toast} type={toastType} />
    </>
  );
};

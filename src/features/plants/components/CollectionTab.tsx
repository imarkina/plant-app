import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Plant } from '../models/plant.types';
import { PlantGrid } from './PlantGrid';
import {
  ALL_ROOMS_OPTION,
  CollectionFilters,
  NO_ROOM_OPTION,
  type CollectionFiltersValue,
} from './CollectionFilters';
import { useLocations } from '../../locations/hooks/useLocations';
import { useCareTasksForPlants } from '../../care-tasks';
import { plantDisplayName } from '../models/plant-display';

type Props = {
  plants: Plant[];
};

/** Поиск и комнаты нужны, только когда растений столько, что их уже не охватить взглядом. */
const FILTERS_MIN_PLANTS = 9;

const INITIAL_FILTERS: CollectionFiltersValue = {
  search: '',
  roomId: ALL_ROOMS_OPTION,
};

export const CollectionTab = ({ plants }: Props) => {
  const navigate = useNavigate();
  const { locations } = useLocations();
  const plantIds = useMemo(() => plants.map((plant) => plant.id), [plants]);
  const { tasksByPlantId } = useCareTasksForPlants(plantIds);
  const [filters, setFilters] = useState<CollectionFiltersValue>(INITIAL_FILTERS);
  const showFilters = plants.length >= FILTERS_MIN_PLANTS;

  const locationNameById = useMemo(
    () => new Map(locations.map((location) => [location.id, location.name])),
    [locations],
  );

  // Скрытые фильтры не должны действовать: иначе после удаления растения список
  // может опустеть без способа сбросить выбор.
  const filteredPlants = !showFilters
    ? plants
    : plants.filter((plant) => {
        const search = filters.search.trim().toLowerCase();

        if (search && !plantDisplayName(plant).toLowerCase().includes(search)) {
          return false;
        }
        if (filters.roomId === NO_ROOM_OPTION && plant.locationId) {
          return false;
        }
        if (
          filters.roomId !== ALL_ROOMS_OPTION &&
          filters.roomId !== NO_ROOM_OPTION &&
          plant.locationId !== filters.roomId
        ) {
          return false;
        }
        return true;
      });

  return (
    <div>
      {showFilters && <CollectionFilters value={filters} onChange={setFilters} rooms={locations} />}
      <PlantGrid
        plants={filteredPlants}
        locationNameById={locationNameById}
        careTasksByPlantId={tasksByPlantId}
        onSelect={(plantId) => void navigate(`/plant/${plantId}`)}
      />
    </div>
  );
};

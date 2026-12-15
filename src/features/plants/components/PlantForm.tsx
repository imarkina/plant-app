import { CollectionTab } from './CollectionTab';
import { usePlantsContext } from '../hooks/usePlantsContext';

/**
 * Вкладка «По симптомам» убрана: семантический поиск по описаниям диагнозов
 * возвращал нерелевантные растения с именами файлов вместо названий. Вопросы
 * про симптомы теперь идут в «Помощник», который видит те же данные.
 */
function PlantForm() {
  const { plants } = usePlantsContext();
  return <CollectionTab plants={plants} />;
}

export default PlantForm;

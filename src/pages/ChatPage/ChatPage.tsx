import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { Header } from '../../shared/ui/components/Header/Header';
import { useChat, ChatInput, ChatMessageList } from '../../features/chat';
import { ProfileAvatarLink } from '../../features/auth';
import { plantDisplayName, plantHealthBucket, plantSpeciesLabel, usePlantsContext } from '../../features/plants';

/** Подсказки строятся из коллекции пользователя, а не из абстрактных примеров. */
function useSuggestions(plantName: string | null): string[] {
  const { plants } = usePlantsContext();

  return useMemo(() => {
    if (plantName) {
      return ['Почему желтеют или сохнут листья?', 'Как часто его поливать?', 'Когда пересаживать?'];
    }
    const sick = plants.find((plant) => plantHealthBucket(plant) === 'sick');
    const first = plants[0];
    return [
      'Что полить сегодня?',
      sick ? `Что делать с «${plantDisplayName(sick)}»?` : null,
      first ? `Как ухаживать за «${plantDisplayName(first)}» зимой?` : null,
    ].filter((text): text is string => text !== null);
  }, [plants, plantName]);
}

export const ChatPage = () => {
  const { messages, sending, sendMessage, stop, retry } = useChat();
  const { plants } = usePlantsContext();
  const [searchParams, setSearchParams] = useSearchParams();

  const plant = plants.find((p) => p.id === searchParams.get('plant')) ?? null;
  const plantName = plant ? plantDisplayName(plant) : null;
  const suggestions = useSuggestions(plantName);

  const plantSpecies = plant ? (plantSpeciesLabel(plant) ?? undefined) : undefined;
  const send = (text: string) => void sendMessage(text, { plantName: plantName ?? undefined, plantSpecies });

  return (
    // Высота экрана минус нижняя навигация: поле ввода стоит внизу даже в пустом чате.
    <div className="flex min-h-[calc(100dvh-6rem)] flex-col desktop:min-h-[calc(100dvh-3rem)]">
      <Header title="Помощник" action={<ProfileAvatarLink />} />

      {plantName && (
        <div className="-mt-2 mb-3 inline-flex items-center gap-2 rounded-full bg-accent-glow py-1 pr-1 pl-3 text-body-sm font-semibold text-accent">
          Про растение: {plantName}
          <button
            type="button"
            onClick={() => setSearchParams({})}
            aria-label="Спрашивать не про конкретное растение"
            className="-my-2 flex size-11 cursor-pointer items-center justify-center rounded-full hover:bg-bg-tertiary"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <ChatMessageList messages={messages} onRetry={retry} />

      <div className="mt-auto" />
      {!sending && (
        <div className="scroll-fade-x -mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-2">
          {suggestions.map((text) => (
            <button
              key={text}
              type="button"
              onClick={() => send(text)}
              className="shrink-0 cursor-pointer rounded-full border border-surface-glass-border bg-bg-secondary px-4 py-2.5 text-body-sm text-text-primary"
            >
              {text}
            </button>
          ))}
        </div>
      )}

      <ChatInput disabled={sending} onSend={send} onStop={stop} />
    </div>
  );
};

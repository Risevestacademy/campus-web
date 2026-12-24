// One remembered choice in localStorage, kept in step in this tab (a custom
// event) and in other tabs (the storage event). Storage may be unavailable
// (private mode, blocked site data): the open document still follows the choice.
export interface StoredPreference<T> {
  read(): T;
  write(value: string | undefined): void;
  subscribe(onChange: () => void, onOtherTab: (value: T) => void): () => void;
}

export function createStoredPreference<T>({
  key,
  changeEvent,
  parse,
}: {
  key: string;
  changeEvent: string;
  parse: (stored: string | null) => T;
}): StoredPreference<T> {
  function read(): T {
    try {
      return parse(window.localStorage.getItem(key));
    } catch {
      return parse(null);
    }
  }

  function write(value: string | undefined): void {
    try {
      if (value === undefined) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, value);
    } catch {
      // Nothing to do: the caller already applied the choice to the document.
    }
    window.dispatchEvent(new Event(changeEvent));
  }

  function subscribe(
    onChange: () => void,
    onOtherTab: (value: T) => void,
  ): () => void {
    function handleStorage(event: StorageEvent): void {
      if (event.key !== key) return;
      onOtherTab(parse(event.newValue));
      onChange();
    }

    window.addEventListener(changeEvent, onChange);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(changeEvent, onChange);
      window.removeEventListener("storage", handleStorage);
    };
  }

  return { read, write, subscribe };
}

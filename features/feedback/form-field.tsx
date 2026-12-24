export const FIELD_CLASS =
  "h-11 rounded-xl px-4 text-base focus-visible:border-cobalt-500 dark:border-shell-line";

export function FieldError({ message }: { message: string | undefined }) {
  return message ? (
    <p role="alert" className="text-destructive text-sm">
      {message}
    </p>
  ) : null;
}

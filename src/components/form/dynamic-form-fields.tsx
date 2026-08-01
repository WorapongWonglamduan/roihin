import type { Control } from "react-hook-form";
import type { FieldConfig } from "./field-config";
import { fieldRegistry } from "./field-registry";

export function DynamicFormFields({
  fields,
  control,
}: {
  fields: FieldConfig[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  control: Control<any>;
}) {
  return (
    <div className="flex flex-col gap-4">
      {fields.map((config) => {
        const Field = fieldRegistry[config.type];
        return <Field key={config.name} config={config} control={control} />;
      })}
    </div>
  );
}

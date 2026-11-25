import { ValidateBy, type ValidationOptions } from 'class-validator';
import { z } from 'zod';

const emailSchema = z.email();
const dateSchema = z.iso.date();
const dateTimeSchema = z.iso.datetime({ offset: true });

export function IsClinicEmail(options?: ValidationOptions) {
  return ValidateBy(
    {
      name: 'isClinicEmail',
      validator: {
        validate: (value: unknown) => emailSchema.safeParse(value).success,
      },
    },
    options,
  );
}

export function IsClinicDate(options?: ValidationOptions) {
  return ValidateBy(
    {
      name: 'isClinicDate',
      validator: {
        validate: (value: unknown) => dateSchema.safeParse(value).success,
      },
    },
    options,
  );
}

export function IsClinicDateTime(options?: ValidationOptions) {
  return ValidateBy(
    {
      name: 'isClinicDateTime',
      validator: {
        validate: (value: unknown) => dateTimeSchema.safeParse(value).success,
      },
    },
    options,
  );
}

export function IsNotFutureDate(options?: ValidationOptions) {
  return ValidateBy(
    {
      name: 'isNotFutureDate',
      validator: {
        validate: (value: unknown) => {
          if (!dateSchema.safeParse(value).success || typeof value !== 'string') return false;
          return value <= new Date().toISOString().slice(0, 10);
        },
      },
    },
    options,
  );
}

export function IsDateInterval(options?: ValidationOptions) {
  return ValidateBy(
    {
      name: 'isDateInterval',
      validator: {
        validate: (to: unknown, args) => {
          const { from } = (args?.object ?? {}) as { from?: unknown };
          return (
            typeof from === 'string' &&
            typeof to === 'string' &&
            dateTimeSchema.safeParse(from).success &&
            dateTimeSchema.safeParse(to).success &&
            Date.parse(from) < Date.parse(to)
          );
        },
      },
    },
    options,
  );
}

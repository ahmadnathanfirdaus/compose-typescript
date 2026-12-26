---
title: Forms
description: Values, rules, errors, and sending in one object. It works with any fields, with a look or without one.
---
`rememberFormState()` keeps what people type, says what is wrong, and sends it.

```ts
const SignUp = () => {
  const form = rememberFormState({
    initial: { email: "", agreed: false },
    rules: {
      email: [Rules.required("We need this to answer you."), Rules.email("This is not an email address.")],
      agreed: Rules.required("Please agree first."),
    },
    errorSummary: (errors) => `${errors.length} fields need another look.`,
    onSubmit: async (values) => {
      const answer = await api.signUp(values);
      if (answer.isTaken) return { errors: { email: "This address is taken." } };
    },
  });
  Form({ state: form, label: "Sign up" }, () => {
    TextField({ label: "Email", type: "email", ...form.field("email") });
    Checkbox({ label: "I agree", ...form.field("agreed") });
    Button({ type: "submit", loading: form.isSubmitting }, () => Text("Sign up"));
  });
  if (form.error) Text(form.error);
};
```

For one field, such as a search, `mutableStateOf` is enough. The page about [text fields](ui:/components/text-field) has a form that you can try.

## Fields

`form.field("email")` gives everything that a component needs: the value, the function that changes it, the error, and the name. Values that are true or false come as `checked` and `onCheckedChange`, all others as `value` and `onValueChange`. TypeScript knows the paths, and complains about a field that is not in `initial`.

`form.info("email")` tells more, such as `isTouched` and `isChecking`. `form.set("email", "")` changes a value from code.

## When errors show

An error shows once somebody has left the field, and then follows every change. Sending shows all of them. With `showErrors: "change"` they show earlier, and with `"submit"` not before the form is sent.

## Rules

A rule is a function that gives a text, or `null` when all is well. It runs again when anything it depends on changes.

```ts
const afterStart: Rule<string, { start: string; end: string }> = (end, { values }) => (end < values.start ? "This is before the start." : null);
```

| Rule | Checks |
|---|---|
| `Rules.required(text)` | that something was given. A checkbox has to be on |
| `Rules.length({ min, max }, text)` | how many characters, or how many items in a list |
| `Rules.range({ min, max }, text)` | a number, or a text with a number in it |
| `Rules.pattern(/\d{5}/, text)` | that the whole text fits |
| `Rules.email(text)` | an email address |
| `Rules.matches("password", text)` | that it is the same as the field next to it |
| `Rules.async(check)` | whatever a server knows |

All but `required` accept an empty field, so a field that may stay empty needs nothing else. A text can be a function, for apps whose language can change: `() => getString(locale, "required")`.

`Rules.async()` waits until people pause, runs after the other rules are fine, and drops an answer that comes too late.

```ts
const name = [
  Rules.required("What should we call you?"),
  Rules.async(async (value, { signal }) => ((await api.isTaken(value, signal)) ? "This name is taken." : null)),
];
```

## Lists

```ts
interface Phone { number: string }

const Phones = () => {
  const form = rememberFormState({
    initial: { phones: [] as Phone[] },
    rules: { "phones.*.number": Rules.required("Fill in the number.") },
  });
  const phones = form.list("phones");
  Column({ modifier: Modifier.then(keepFocusInside()) }, () => {
    for (const phone of phones.items) key(phone.id, () => {
      TextField({ label: "Phone", ...phone.field("number") });
      Button({ variant: "text", onClick: () => phone.remove() }, () => Text("Remove"));
    });
  });
  Button({ onClick: () => phones.add({ number: "" }) }, () => Text("Add a phone"));
};
```

`phone.remove()` and `phone.moveTo(0)` take errors along. `keepFocusInside()` keeps the focus in the list when the row that had it goes away. For a part of a form, such as an address, pass `form.at("address")` to a composable.

## Several steps

`validate()` takes the fields of a step. It shows what is wrong with them, waits for their async rules, and says whether people can go on. Fields that nobody has seen yet stay quiet.

```ts
const Order = () => {
  const step = remember(() => mutableStateOf(0));
  const form = rememberFormState({
    initial: { name: "", address: { city: "" }, note: "" },
    rules: { name: Rules.required("Who gets it?"), "address.city": Rules.required("Where to?") },
    onSubmit: (values) => console.log(values),
  });
  const next = async () => {
    if (await form.validate(["name", "address"])) step.value++;
  };
  Button({ onClick: next }, () => Text("Continue"));
};
```

A path stands for everything in it, so `"address"` includes `"address.city"`. [Stepper](ui:/components/stepper) shows where people are.

## Schemas

`schema` takes any library that follows [Standard Schema](https://standardschema.dev), such as Zod or Valibot. `onSubmit` then gets what the schema makes of the values.

> This was tested with a schema written by hand that follows the specification, and not with the libraries themselves.

## In a ViewModel

```ts
class ProfileViewModel extends ViewModel {
  readonly form = new FormState({
    initial: { name: "" },
    rules: { name: Rules.required("Fill in your name.") },
    onSubmit: (values) => api.save(values),
    scope: this.viewModelScope,
  });
}
```

## Keep it, and ask before leaving

`saveable: true` brings the values back after a reload and with the back button. They are not encrypted, so leave out what is secret: `saveable: { except: ["password"] }`.

`rememberUnsavedChangesBlocker(form)` holds people back while something is not saved.

```ts
const LeaveQuestion = (form: FormState<{ name: string }>) => {
  const blocker = rememberUnsavedChangesBlocker(form);
  AlertDialog({
    open: blocker.pending !== null, title: "Leave without saving?", confirmLabel: "Leave", dismissLabel: "Stay",
    onConfirm: blocker.proceed, onDismissRequest: blocker.stay,
  });
};
```

## Good to know

- Return `{ errors }` from `onSubmit` for what the server found. Any other answer counts as saved.
- An error for a path that no field has ends up in `form.error`, so show that too.
- The second argument of `onSubmit` has `changes` with only what changed, for a PATCH request, and a `signal`.
- `form.reset()` goes back to the beginning. `form.reset(values)` begins with others, such as those that were just loaded.

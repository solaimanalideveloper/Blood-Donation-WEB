export interface ContactFormInput {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export type ContactFormErrors = Partial<Record<keyof ContactFormInput, string>>;

export interface ContactMessage extends ContactFormInput {
  id: string;
  status: "new" | "read" | "resolved";
  createdAt: string;
}

export function validateContactForm(values: ContactFormInput): ContactFormErrors {
  const errors: ContactFormErrors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const subject = values.subject.trim();
  const message = values.message.trim();

  if (!name) errors.name = "Enter your name.";
  else if (name.length > 100) errors.name = "Name must be 100 characters or fewer.";

  if (!email) errors.email = "Enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address.";

  if (!subject) errors.subject = "Enter a subject.";
  else if (subject.length > 200) errors.subject = "Subject must be 200 characters or fewer.";

  if (!message) errors.message = "Enter a message.";
  else if (message.length > 5000) errors.message = "Message must be 5,000 characters or fewer.";

  return errors;
}

export async function submitContactMessage<T>(
  values: ContactFormInput,
  send: (payload: ContactFormInput) => Promise<T>,
): Promise<T> {
  const errors = validateContactForm(values);
  if (Object.keys(errors).length > 0) {
    throw new Error(Object.values(errors)[0]);
  }
  return send({
    name: values.name.trim(),
    email: values.email.trim(),
    subject: values.subject.trim(),
    message: values.message.trim(),
  });
}

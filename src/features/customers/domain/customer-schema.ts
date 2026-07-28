import { z } from "zod";

export const customerSchema = z.object({
  name: z.string().trim().max(200, "名前は200文字以内で入力してください。"),
  email: z.email("有効なメールアドレスを入力してください。").transform((value) => value.trim().toLowerCase()),
});

export type CustomerInput = z.infer<typeof customerSchema>;

export const customerIdSchema = z.uuid();

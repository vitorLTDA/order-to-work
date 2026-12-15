import { Link, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useDemo, Field } from "@/components/shared/helpers";
import { authErrorMessage, login as loginUser, register as registerUser } from "@/services/auth";
import type { User } from "@/services/types";
import { StoreShell } from "@/components/storefront/shell";

const schema = z.object({
  name: z.string().optional(),
  email: z.email("E-mail inválido"),
  password: z.string().min(1, "Informe a senha"),
});

type FormValues = z.infer<typeof schema>;

export function LoginPage() {
  const { update } = useDemo();
  const navigate = useNavigate();
  const [register, setRegister] = useState(false);
  const [formError, setFormError] = useState("");
  const form = useForm<FormValues>({ resolver: zodResolver(schema) });

  const go = async (user: User) => {
    await update((draft) => {
      draft.session = user;
    });
    void navigate({
      to: user.role === "manager" ? "/painel" : user.role === "employee" ? "/producao" : "/conta",
    });
  };

  const submit = form.handleSubmit(async (values) => {
    setFormError("");

    if (register) {
      const name = values.name?.trim() ?? "";

      if (name.length < 2) {
        form.setError("name", { message: "Informe seu nome" });
        return;
      }

      if (values.password.length < 8) {
        form.setError("password", { message: "Mínimo de 8 caracteres" });
        return;
      }

      try {
        const user = await registerUser({
          name,
          email: values.email,
          password: values.password,
        });
        await go(user);
      } catch (error) {
        setFormError(authErrorMessage(error, "register"));
      }

      return;
    }

    try {
      const user = await loginUser({ email: values.email, password: values.password });
      await go(user);
    } catch (error) {
      setFormError(authErrorMessage(error, "login"));
    }
  });

  return (
    <StoreShell>
      <section className="store-section login-page">
        <div className="page-heading">
          <span className="eyebrow">BEM-VINDA DE VOLTA</span>
          <h1>{register ? "Criar conta" : "Entrar"}</h1>
        </div>
        <form onSubmit={submit}>
          {register && (
            <Field label="Nome">
              <input autoComplete="name" {...form.register("name")} />
              <small className="form-error">{form.formState.errors.name?.message}</small>
            </Field>
          )}
          <Field label="E-mail">
            <input type="email" autoComplete="email" {...form.register("email")} />
            <small className="form-error">{form.formState.errors.email?.message}</small>
          </Field>
          <Field label="Senha">
            <input
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              {...form.register("password")}
            />
            <small className="form-error">{form.formState.errors.password?.message}</small>
          </Field>
          {formError && (
            <p className="form-error" role="alert">
              {formError}
            </p>
          )}
          <Button variant="luxury" type="submit" disabled={form.formState.isSubmitting}>
            {register ? "Criar conta" : "Entrar"}
          </Button>
          <Button
            type="button"
            variant="link"
            disabled={form.formState.isSubmitting}
            onClick={() => {
              setRegister(!register);
              setFormError("");
              form.clearErrors();
            }}
          >
            {register ? "Já tenho conta" : "Criar uma conta"}
          </Button>
        </form>
        <div className="demo-accounts">
          <h3>Acesso à sua conta</h3>
          <p>Entre com uma conta cadastrada. Novos cadastros são criados como clientes.</p>
          <Link to="/" className="underline">
            Voltar à loja
          </Link>
        </div>
      </section>
    </StoreShell>
  );
}

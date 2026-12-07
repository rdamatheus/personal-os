# Recuperação de senha — Personal OS (2026-12-07)

Escopo autorizado: recuperação de senha por e-mail, sem alterações em outros sistemas.
- Login: modo de recuperação com mensagem neutra e tratamento de limite de solicitações.
- Retorno: reutiliza /auth/callback/ e PKCE; identifica PASSWORD_RECOVERY antes de renderizar o formulário; não troca o código duas vezes.
- Nova senha: confirmação, mínimo de oito caracteres, atualização pelo SDK e encerramento local da sessão.
- Não altera políticas, tabelas, templates de e-mail, Site URL nem configurações de autenticação compartilhadas.
- O fluxo PKCE exige o mesmo navegador/perfil usado para solicitar o link. A aplicação precisa ter o callback permitido na configuração de redirecionamento do Supabase e e-mail habilitado.
- Validação de aceite: build; abrir login publicado; solicitar recuperação com conta autorizada; verificar destino do e-mail; testar senha divergente, senha válida, link expirado e login com a nova senha. Não usar conta de terceiro ou registrar credenciais.
- A entrega por e-mail e a redefinição real dependem de teste do titular. Não declarar o fluxo ponta a ponta validado antes disso.

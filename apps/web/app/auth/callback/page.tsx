'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, callbackHasCode, callbackHasError, getRecoveryUserId, hasCallbackSignIn, clearRecoveryUserId } from '../../../lib/supabase';

export default function AuthCallbackPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'loading' | 'recovery' | 'error' | 'success'>('loading');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function finish() {
      try {
        if (callbackHasError) throw new Error('Link inválido ou expirado. Solicite um novo link.');
        // The SDK performs the PKCE exchange once during initialization.
        const initialized = await supabase.auth.initialize();
        if (initialized.error) throw initialized.error;
        const current = await supabase.auth.getSession();
        if (current.error) throw current.error;
        if (!current.data.session) throw new Error('Sessão não encontrada. Abra o link no mesmo navegador em que solicitou a recuperação.');
        // Initialization may schedule the auth event just after returning the session.
        // Wait for the actual recovery/sign-in event rather than guessing from a session alone.
        if (callbackHasCode) {
          for (let i = 0; i < 40 && active && !getRecoveryUserId() && !hasCallbackSignIn(); i++) {
            await new Promise(resolve => window.setTimeout(resolve, 100));
          }
        }
        if (!active) return;
        if (getRecoveryUserId() === current.data.session.user.id) {
          setMode('recovery');
          return;
        }
        if (callbackHasCode && !hasCallbackSignIn()) throw new Error('Não foi possível confirmar o link. Solicite um novo link.');
        router.replace('/');
      } catch {
        if (active) {
          setError('Não foi possível validar o link. Ele pode estar expirado ou ter sido aberto em outro navegador. Solicite um novo link no login.');
          setMode('error');
        }
      }
    }
    void finish();
    return () => { active = false; };
  }, [router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < 8) { setError('Use pelo menos 8 caracteres.'); return; }
    if (password !== confirm) { setError('As senhas não coincidem.'); return; }
    setSaving(true);
    try {
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !data.session || getRecoveryUserId() !== data.session.user.id) {
        setMode('error'); setError('Sessão de recuperação inválida. Solicite um novo link.'); return;
      }
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) { setError('Não foi possível alterar a senha. Use uma senha nova e mais forte ou solicite outro link.'); return; }
      setPassword(''); setConfirm('');
      clearRecoveryUserId();
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
      setMode('success');
      if (signOutError) setError('Senha alterada, mas não foi possível encerrar a sessão. Entre novamente quando necessário.');
    } catch {
      setError('Não foi possível confirmar a operação. Tente novamente ou solicite outro link.');
    } finally { setSaving(false); }
  }

  return <main style={{minHeight:'100vh',display:'grid',placeItems:'center',background:'#090c11',color:'#eef2f7',fontFamily:'Inter,system-ui,sans-serif',padding:24}}>
    <section style={{width:'100%',maxWidth:420,textAlign:'center',boxSizing:'border-box'}}>
      <div style={{fontSize:30,marginBottom:12}}>⌁</div>
      <h1 style={{fontSize:24,margin:'0 0 10px'}}>{mode==='recovery'?'Defina sua nova senha':mode==='success'?'Senha alterada':mode==='error'?'Link não validado':'Concluindo seu acesso…'}</h1>
      {error ? <p role="alert" style={{color:'#efaaaa',lineHeight:1.5}}>{error}</p> : null}
      {mode==='loading' ? <p style={{color:'#7f8998'}}>Validando sua sessão.</p> : null}
      {mode==='recovery' ? <form onSubmit={submit} style={{display:'grid',gap:14,textAlign:'left',marginTop:22}}>
        <label style={label}>Nova senha<input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} style={input}/></label>
        <label style={label}>Confirme a nova senha<input required minLength={8} type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} style={input}/></label>
        <button disabled={saving} style={button}>{saving?'Salvando…':'Salvar nova senha'}</button>
      </form> : null}
      {mode==='success' ? <p role="status" style={{color:'#9ce0b9'}}>Sua senha foi atualizada.</p> : null}
      {(mode==='success'||mode==='error') ? <button onClick={()=>router.replace('/login/')} style={button}>Voltar ao login</button> : null}
    </section>
  </main>;
}

const label:React.CSSProperties={display:'grid',gap:8,fontSize:13,color:'#b9c1cc'};
const input:React.CSSProperties={boxSizing:'border-box',width:'100%',border:'1px solid #2b3441',borderRadius:12,padding:'13px 14px',background:'#0b1016',color:'#eef2f7',font:'inherit'};
const button:React.CSSProperties={border:0,borderRadius:12,padding:'12px 15px',fontWeight:800,cursor:'pointer',background:'#e8edf9',color:'#10141b'};

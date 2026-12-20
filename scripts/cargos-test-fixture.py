"""Prepara contas apenas na instância de teste explicitamente identificada."""
import json, os, secrets, uuid
from pathlib import Path
import psycopg

url = os.environ['RESENHA_CARGOS_TEST_DATABASE_URL']
if '127.0.0.1:54322' not in url:
    raise RuntimeError('O fixture aceita somente o banco de teste pelo túnel local.')
users = [{'id': str(uuid.uuid4()), 'email': f'cargos-{secrets.token_hex(6)}@example.com',
          'password': secrets.token_urlsafe(18), 'name': name} for name in ('Dono Teste', 'Gerente Teste', 'Membro Teste')]
room = str(uuid.uuid4())
with psycopg.connect(url, connect_timeout=10) as db:
    with db.cursor() as c:
        for u in users:
            c.execute('''insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,
               raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
               values('00000000-0000-0000-0000-000000000000',%s,'authenticated','authenticated',%s,extensions.crypt(%s,extensions.gen_salt('bf')),now(),
               '{"provider":"email","providers":["email"]}',jsonb_build_object('display_name',%s::text),now(),now(),'','','','')''',
               (u['id'],u['email'],u['password'],u['name']))
            c.execute('''insert into auth.identities(provider_id,user_id,identity_data,provider,created_at,updated_at)
                values(%s,%s,jsonb_build_object('sub',%s::text,'email',%s::text,'email_verified',true),'email',now(),now())''',
                (u['id'],u['id'],u['id'],u['email']))
            c.execute('insert into public.profiles(id,display_name) values(%s,%s) on conflict(id) do nothing',(u['id'],u['name']))
        c.execute("insert into public.rooms(id,name,owner_id,kind) values(%s,'Servidor Teste de Cargos',%s,'room')",(room,users[0]['id']))
        for i,u in enumerate(users):
            c.execute('insert into public.room_members(room_id,user_id,base_role) values(%s,%s,%s)',(room,u['id'],'owner' if i == 0 else 'member'))
        c.execute("notify pgrst, 'reload schema'")
Path(os.environ['RESENHA_CARGOS_TEST_FIXTURE']).write_text(json.dumps({'users':users,'room':room}),encoding='utf8')
print('Contas e servidor de teste criados no banco isolado.')

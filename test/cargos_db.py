"""Exercita autorização de cargos em PostgreSQL isolado, com rollback obrigatório."""
import os
import uuid
import psycopg

url = os.environ['RESENHA_CARGOS_TEST_DATABASE_URL']
owner, admin, manager, lower, peer, outsider = [uuid.uuid4() for _ in range(6)]
room, other = uuid.uuid4(), uuid.uuid4()

with psycopg.connect(url) as db:
    try:
        with db.cursor() as c:
            c.execute("insert into public.rooms(id,owner_id,kind) values (%s,%s,'room'),(%s,%s,'room')", (room,owner,other,outsider))
            c.executemany("insert into public.room_members(room_id,user_id,base_role) values (%s,%s,%s)", [
                (room,owner,'owner'),(room,admin,'member'),(room,manager,'member'),
                (room,lower,'member'),(room,peer,'member'),(other,outsider,'owner')])
            c.execute('set local role authenticated')

            def act(user):
                c.execute("select set_config('request.jwt.claim.sub',%s,true)",(str(user),))

            def save(name, position, *, role=None, full=False, manage=False, kick=False, channels=False):
                c.execute('select (public.save_role_v2(%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)).id',
                    (room,role,name,'#112233','⭐',position,full,kick,False,manage,False,channels))
                return c.fetchone()[0]

            def denied(fn):
                c.execute('savepoint expected_denial')
                try:
                    fn()
                except psycopg.Error:
                    c.execute('rollback to savepoint expected_denial')
                else:
                    raise AssertionError('Uma operação não autorizada foi aceita')
                finally:
                    c.execute('release savepoint expected_denial')

            act(owner)
            admin_role = save('Admin', 100, full=True)
            manager_role = save('Gerente', 50, manage=True, kick=True)
            lower_role = save('Membro', 10)
            peer_role = save('Mesmo nível', 50)
            for user, role in [(admin,admin_role),(manager,manager_role),(lower,lower_role),(peer,peer_role)]:
                c.execute('select public.assign_role(%s,%s,%s)',(room,user,role))

            act(manager)
            assert c.execute("select public.can_act_on(%s,%s,'kick')",(room,lower)).fetchone()[0]
            assert not c.execute("select public.can_act_on(%s,%s,'kick')",(room,peer)).fetchone()[0]
            denied(lambda: save('Escalada',51))
            denied(lambda: save('Escalada',1,full=True))
            denied(lambda: save('Escalada',1,channels=True))
            denied(lambda: save('Editar igual',10,role=peer_role))
            denied(lambda: c.execute('select public.update_role(%s,%s,%s,false,false,true,false)',(manager_role,'Eu','#112233')))
            denied(lambda: c.execute('select public.assign_role(%s,%s,%s)',(room,lower,admin_role)))
            denied(lambda: c.execute('select public.set_role_channels(%s,true)',(lower_role,)))
            save('Membro atualizado', 11, role=lower_role)
            act(lower)
            denied(lambda: c.execute('select public.delete_role(%s)',(manager_role,)))
            act(outsider)
            denied(lambda: save('Outro servidor',0))
            act(admin)
            denied(lambda: c.execute('select public.role_is_admin(%s,%s)',(room,admin)))
            c.execute('select public.update_room(%s,%s,true)',(room,'Alterado'))
            c.execute('select public.transfer_ownership(%s,%s)',(room,admin))
            c.execute('reset role')
            assert c.execute('select owner_id=%s from public.rooms where id=%s',(admin,room)).fetchone()[0]
            print('OK: hierarquia, concessão, APIs antigas, isolamento e administração completa.')
    finally:
        db.rollback()

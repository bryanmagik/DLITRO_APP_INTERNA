-- ONLY staging. Datos base 100 % ficticios para poder usar la app contra staging.
--
-- Crea: 2 sucursales, 1 usuario por rol (10), categorias, productos ficticios,
-- sabores extra y tarifas de despacho/despachador (mismos tramos que produccion).
-- No crea pedidos ni turnos: esos se generan usando la app.
--
-- La contrasena de los usuarios NO va en el repo. Ejecutar en la misma sesion:
--   select set_config('dlitro.seed_password', '<contrasena>', false);
--   <contenido de este archivo>
--
-- Guardas: aborta si la base tiene pedidos (produccion) o si el seed ya se cargo.
-- Namespace de UUIDs: e5xxxxxx-0000-4000-8000-...
-- Emails: <rol>@staging.dlitro.test

begin;

do $$
begin
  assert coalesce(current_setting('dlitro.seed_password', true), '') <> '',
    'Falta dlitro.seed_password (ver encabezado)';
  assert (select count(*) from public.pedidos) = 0,
    'La base tiene pedidos: esto NO es un staging vacio. Abortando.';
  assert not exists (select 1 from public.sucursales where id = 'e5100000-0000-4000-8000-000000000001'),
    'Seed staging_base ya cargado';
end $$;

-- Sucursales
insert into public.sucursales (id, nombre, direccion, telefono, latitud, longitud, activo) values
  ('e5100000-0000-4000-8000-000000000001', 'STAGING Centro', 'Av. Libertador Bernardo O''Higgins 1449, Santiago', '+56900000001', -33.4440000, -70.6550000, true),
  ('e5100000-0000-4000-8000-000000000002', 'STAGING Norte',  'Av. Independencia 1000, Independencia',           '+56900000002', -33.4140000, -70.6560000, true);

-- Usuarios (auth + perfil)
create temporary table _seed_users (id uuid, email text, nombre text, rol public.rol_usuario, sucursal_id uuid) on commit drop;
insert into _seed_users values
  ('e5200000-0000-4000-8000-000000000001', 'superadmin@staging.dlitro.test', 'Super Admin',   'superadmin',      null),
  ('e5200000-0000-4000-8000-000000000002', 'admin@staging.dlitro.test',      'Admin',         'admin',           null),
  ('e5200000-0000-4000-8000-000000000003', 'dueno@staging.dlitro.test',      'Dueno',         'dueno_dlitro',    null),
  ('e5200000-0000-4000-8000-000000000004', 'contador@staging.dlitro.test',   'Contador',      'contador_rrhh',   null),
  ('e5200000-0000-4000-8000-000000000005', 'encargado@staging.dlitro.test',  'Encargado',     'encargado',       'e5100000-0000-4000-8000-000000000001'),
  ('e5200000-0000-4000-8000-000000000006', 'tomador@staging.dlitro.test',    'Tomador',       'tomador_pedidos', 'e5100000-0000-4000-8000-000000000001'),
  ('e5200000-0000-4000-8000-000000000007', 'cocina@staging.dlitro.test',     'Preparador',    'preparador',      'e5100000-0000-4000-8000-000000000001'),
  ('e5200000-0000-4000-8000-000000000008', 'despachador@staging.dlitro.test','Despachador',   'despachador',     'e5100000-0000-4000-8000-000000000001'),
  ('e5200000-0000-4000-8000-000000000009', 'bodega@staging.dlitro.test',     'Jefe Bodega',   'jefe_bodega',     null),
  ('e5200000-0000-4000-8000-000000000010', 'logistica@staging.dlitro.test',  'Logistica',     'logistica',       null),
  ('e5200000-0000-4000-8000-000000000011', 'tomador.norte@staging.dlitro.test', 'Tomador Norte', 'tomador_pedidos', 'e5100000-0000-4000-8000-000000000002');

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, email_change,
  email_change_token_new, recovery_token
)
select '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
       extensions.crypt(current_setting('dlitro.seed_password'), extensions.gen_salt('bf')),
       now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
       now(), now(), '', '', '', ''
from _seed_users u;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now()
from _seed_users u;

insert into public.usuarios (id, nombre, apellido, rol, sucursal_id, activo)
select u.id, u.nombre, 'Staging', u.rol, u.sucursal_id, true from _seed_users u;

-- Catalogo
insert into public.categorias (id, nombre, orden) values
  ('e5300000-0000-4000-8000-000000000001', 'Mojitos', 1),
  ('e5300000-0000-4000-8000-000000000002', 'Mojitos Sin Alcohol', 2),
  ('e5300000-0000-4000-8000-000000000003', 'Coladas', 3),
  ('e5300000-0000-4000-8000-000000000004', 'Coladas Sin Alcohol', 4),
  ('e5300000-0000-4000-8000-000000000005', 'Promociones', 5);

insert into public.productos (id, nombre, precio, categoria_id, tiene_alcohol, activo) values
  ('e5400000-0000-4000-8000-000000000001', 'TEST Mojito Clasico 1L',      7000, 'e5300000-0000-4000-8000-000000000001', true,  true),
  ('e5400000-0000-4000-8000-000000000002', 'TEST Mojito Frutilla 1L',     8000, 'e5300000-0000-4000-8000-000000000001', true,  true),
  ('e5400000-0000-4000-8000-000000000003', 'TEST Mojito Sin Alcohol 1L',  6000, 'e5300000-0000-4000-8000-000000000002', false, true),
  ('e5400000-0000-4000-8000-000000000004', 'TEST Pina Colada 1L',         8000, 'e5300000-0000-4000-8000-000000000003', true,  true),
  ('e5400000-0000-4000-8000-000000000005', 'TEST Colada Sin Alcohol 1L',  6500, 'e5300000-0000-4000-8000-000000000004', false, true),
  ('e5400000-0000-4000-8000-000000000006', 'TEST Promo 2 Mojitos',       13000, 'e5300000-0000-4000-8000-000000000005', true,  true);

insert into public.sabores_extra (id, nombre, precio, activo) values
  ('e5500000-0000-4000-8000-000000000001', 'TEST Pulpa de pina', 1000, true),
  ('e5500000-0000-4000-8000-000000000002', 'TEST Pulpa de frutilla', 1000, true);

-- Tarifas (mismos tramos y montos que produccion al 2026-12-21)
insert into public.tarifas_despacho (tramo, distancia_desde, distancia_hasta, descripcion, precio) values
  (1, 0,    3.5,  'Hasta 3.5 km',     2500),
  (2, 3.5,  7,    '3.5 km a 7 km',    3500),
  (3, 7,    10.5, '7 km a 10.5 km',   4500),
  (4, 10.5, 14,   '10.5 km a 14 km',  5500),
  (5, 14,   17.5, '14 km a 17.5 km',  6500),
  (6, 17.5, 21,   '17.5 km a 21 km',  7500);

insert into public.tarifas_despachador (horas, descripcion, monto) values
  (0, 'Menos de 8 horas', 11000), (8, '8 horas', 18000), (9, '9 horas', 18000),
  (10, '10 horas', 21000), (11, '11 horas', 21000), (12, '12 horas', 21000),
  (13, '13 horas', 21000), (14, '14 horas', 21000), (15, '15 horas', 21000);

commit;

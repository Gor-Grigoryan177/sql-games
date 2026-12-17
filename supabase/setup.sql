-- SQL խաղեր · Supabase-ի կարգավորում
-- Գործարկիր այս ամբողջ ֆայլը Supabase-ի SQL Editor-ում մեկ անգամ (Run)։
-- Վերջում ավելացրու ուսուցչի email-ը teachers աղյուսակում (տե՛ս ներքևում)։

-- 1) Արդյունքների աղյուսակը
create table if not exists public.results (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  game         text not null check (game in ('yerevan_food', 'cinema', 'detective2')),
  student      text not null check (char_length(student) between 2 and 60),
  group_code   text not null check (char_length(group_code) between 1 and 20),
  tool         text check (tool in ('dbeaver', 'sqlyog')),
  score        int  not null check (score between 0 and 2000),
  max_score    int  not null check (max_score between 100 and 2000),
  stars        int  not null check (stars between 1 and 3),
  alone        int  not null check (alone between 0 and 20),
  h1           int  not null check (h1 between 0 and 20),
  h2           int  not null check (h2 between 0 and 20),
  h3           int  not null check (h3 between 0 and 20),
  wrongs       int  not null check (wrongs between 0 and 1000),
  away_count   int  not null check (away_count between 0 and 1000),
  away_ms      bigint not null check (away_ms >= 0),
  duration_ms  bigint not null check (duration_ms >= 0),
  tasks        jsonb not null check (jsonb_typeof(tasks) = 'array' and jsonb_array_length(tasks) <= 20)
);

-- 2) Ուսուցիչների ցուցակը (միայն սրանք կարող են կարդալ արդյունքները)
create table if not exists public.teachers (
  email text primary key
);

-- 3) Անվտանգություն (Row Level Security)
alter table public.results  enable row level security;
alter table public.teachers enable row level security;

-- Ուսանողները (anon) կարող են ՄԻԱՅՆ ավելացնել արդյունք, ոչ կարդալ, ոչ փոխել, ոչ ջնջել
drop policy if exists "students insert" on public.results;
create policy "students insert" on public.results
  for insert to anon, authenticated
  with check (true);

-- Կարդալ կարող է միայն մուտք գործած ուսուցիչը, որի email-ը կա teachers-ում
drop policy if exists "teachers read" on public.results;
create policy "teachers read" on public.results
  for select to authenticated
  using (exists (select 1 from public.teachers t where t.email = (auth.jwt() ->> 'email')));

-- Ուսուցիչը կարող է ջնջել (օր.՝ փորձնական կամ կրկնակի արդյունքները)
drop policy if exists "teachers delete" on public.results;
create policy "teachers delete" on public.results
  for delete to authenticated
  using (exists (select 1 from public.teachers t where t.email = (auth.jwt() ->> 'email')));

-- Ուսուցիչը կարող է տեսնել, որ ինքը ուսուցիչ է (էջը սա է ստուգում)
drop policy if exists "teacher sees self" on public.teachers;
create policy "teacher sees self" on public.teachers
  for select to authenticated
  using (email = (auth.jwt() ->> 'email'));

-- anon-ը չպետք է կարդա արդյունքները
revoke select, update, delete on public.results from anon;
grant insert on public.results to anon;
grant select, delete on public.results to authenticated;
grant select on public.teachers to authenticated;

create index if not exists results_created_idx on public.results (created_at desc);
create index if not exists results_group_idx on public.results (group_code);

-- 4) Ավելացրու ուսուցչի email-ը (փոխիր իրականով և գործարկիր)
-- insert into public.teachers (email) values ('teacher@example.com');

-- 5) Ուսուցչի պրոֆիլ. անուն և լուսանկար
alter table public.teachers add column if not exists display_name text check (char_length(display_name) <= 60);
alter table public.teachers add column if not exists avatar_url text check (char_length(avatar_url) <= 500);

drop policy if exists "teacher updates self" on public.teachers;
create policy "teacher updates self" on public.teachers
  for update to authenticated
  using (email = (auth.jwt() ->> 'email'))
  with check (email = (auth.jwt() ->> 'email'));
grant update (display_name, avatar_url) on public.teachers to authenticated;

-- Լուսանկարների պահոց (հանրային կարդալու համար, բեռնել կարող է միայն ուսուցիչը)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "teacher avatar read" on storage.objects;
create policy "teacher avatar read" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars');

drop policy if exists "teacher avatar insert" on storage.objects;
create policy "teacher avatar insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text
              and exists (select 1 from public.teachers t where t.email = (auth.jwt() ->> 'email')));

drop policy if exists "teacher avatar update" on storage.objects;
create policy "teacher avatar update" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- 6) ⇄ այլ պատուհան / ծրագիր անցնելը (DBeaver, SQLyog, chat…)
alter table public.results add column if not exists blur_count int not null default 0 check (blur_count between 0 and 5000);
alter table public.results add column if not exists blur_ms bigint not null default 0 check (blur_ms >= 0);

-- 7) Բազայի տարբերակներ (Yerevan Food և CineYerevan՝ 1–4, դետեկտիվ՝ null)
alter table public.results add column if not exists variant int;
alter table public.results drop constraint if exists results_variant_chk;
alter table public.results add constraint results_variant_chk check (variant is null or variant between 1 and 4);

-- 8) Ժամաչափ և «Հանձնել». քանի առաջադրանք է կատարվել և ինչպես է ավարտվել խաղը
alter table public.results add column if not exists solved int;
alter table public.results add column if not exists finish text;
alter table public.results drop constraint if exists results_finish_chk;
alter table public.results add constraint results_finish_chk check (finish is null or finish in ('done','submit','timeout'));

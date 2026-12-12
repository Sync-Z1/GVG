-- 塵煙似夢:在 Supabase 的 SQL Editor 貼上整段、按 Run。
-- 只建一張表:每筆資料(成員、場次、戰報、設定)一列,內容是 JSON。
create table if not exists public.docs (
  key        text primary key,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

-- 只有登入的人能讀寫(沒登入的人什麼都看不到)
alter table public.docs enable row level security;

drop policy if exists "docs_select" on public.docs;
drop policy if exists "docs_insert" on public.docs;
drop policy if exists "docs_update" on public.docs;
drop policy if exists "docs_delete" on public.docs;
create policy "docs_select" on public.docs for select to authenticated using (true);
create policy "docs_insert" on public.docs for insert to authenticated with check (true);
create policy "docs_update" on public.docs for update to authenticated using (true) with check (true);
create policy "docs_delete" on public.docs for delete to authenticated using (true);

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Avatar, Pill, ScreenHead } from "@/components/ui";
import { subscribePresence } from "@/lib/presence";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";

interface ChannelRow {
  id: string;
  name: string;
  visibility: string;
}
interface PersonRow {
  id: string;
  full_name: string;
}
interface MessageRow {
  id: string;
  body: string;
  created_at: string;
  sender: { full_name: string | null } | null;
}
type Selected =
  | { kind: "channel"; id: string; name: string }
  | { kind: "dm"; id: string; name: string; personId: string };

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function CommunicationPage() {
  const configured = isSupabaseConfigured();
  const supabase = useMemo(() => (configured ? createClient() : null), [configured]);

  const [me, setMe] = useState<{ id: string; name: string; business_id: string } | null>(null);
  const [channels, setChannels] = useState<ChannelRow[]>([]);
  const [people, setPeople] = useState<PersonRow[]>([]);
  const [online, setOnline] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Selected | null>(null);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const messagesEnd = useRef<HTMLDivElement | null>(null);

  const loadChannels = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from("channels")
      .select("id, name, visibility")
      .order("created_at", { ascending: true });
    if (error) {
      setError(error.message);
      return;
    }
    setChannels(data ?? []);
    setSelected((cur) =>
      cur ?? (data?.[0] ? { kind: "channel", id: data[0].id, name: data[0].name } : null),
    );
  }, [supabase]);

  const loadMessages = useCallback(
    async (sel: Selected) => {
      if (!supabase) return;
      const query =
        sel.kind === "channel"
          ? supabase
              .from("messages")
              .select("id, body, created_at, sender:profiles(full_name)")
              .eq("channel_id", sel.id)
          : supabase
              .from("dm_messages")
              .select("id, body, created_at, sender:profiles(full_name)")
              .eq("thread_id", sel.id);
      const { data, error } = await query.order("created_at", { ascending: true });
      if (error) {
        setError(error.message);
        return;
      }
      setMessages((data ?? []) as unknown as MessageRow[]);
    },
    [supabase],
  );

  // initial load: who am I + channels + the company directory for DMs
  useEffect(() => {
    if (!supabase) return;
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, business_id")
          .eq("id", user.id)
          .single();
        setMe({
          id: user.id,
          name: profile?.full_name ?? user.email ?? "Me",
          business_id: profile?.business_id ?? "",
        });
        const { data: dir } = await supabase
          .from("profiles")
          .select("id, full_name")
          .neq("id", user.id)
          .eq("status", "active")
          .order("full_name");
        setPeople(((dir ?? []) as any[]).map((p) => ({ id: p.id, full_name: p.full_name ?? "—" })));
      }
      await loadChannels();
    })();
  }, [supabase, loadChannels]);

  // live presence: everyone signed in shows a green dot, like Slack.
  // Reads the shared app-wide presence room (joined once per tab).
  useEffect(() => subscribePresence((ids) => setOnline(new Set(ids))), []);

  // load + subscribe to the selected conversation (channel or DM)
  useEffect(() => {
    if (!supabase || !selected) return;
    loadMessages(selected);
    const table = selected.kind === "channel" ? "messages" : "dm_messages";
    const filter =
      selected.kind === "channel"
        ? `channel_id=eq.${selected.id}`
        : `thread_id=eq.${selected.id}`;
    const sub = supabase
      .channel(`${table}:${selected.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table, filter },
        () => loadMessages(selected),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(sub);
    };
  }, [supabase, selected, loadMessages]);

  // autoscroll
  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !selected || !me) return;
    const body = text.trim();
    if (!body) return;
    setText("");
    const { error } =
      selected.kind === "channel"
        ? await supabase.from("messages").insert({ channel_id: selected.id, sender_id: me.id, body })
        : await supabase.from("dm_messages").insert({ thread_id: selected.id, sender_id: me.id, body });
    if (error) {
      setError(error.message);
      setText(body);
      return;
    }
    loadMessages(selected);
  }

  async function createChannel() {
    if (!supabase || !me) return;
    const name = window.prompt("New channel name (e.g. marketing):")?.trim();
    if (!name) return;
    const { data, error } = await supabase
      .from("channels")
      .insert({
        name,
        business_id: me.business_id,
        visibility: "public",
        type: "company",
        created_by: me.id,
      })
      .select("id, name, visibility")
      .single();
    if (error) {
      setError(error.message);
      return;
    }
    await loadChannels();
    if (data) setSelected({ kind: "channel", id: data.id, name: data.name });
  }

  /** Open (or create) the one-to-one DM thread with a person. */
  async function openDm(person: PersonRow) {
    if (!supabase || !me) return;
    setError(null);
    // My threads with their member lists — RLS only returns threads I'm in.
    const { data: threads, error: readErr } = await supabase
      .from("dm_threads")
      .select("id, dm_members(user_id)");
    if (readErr) {
      setError(readErr.message);
      return;
    }
    const existing = ((threads ?? []) as any[]).find((t) => {
      const ids = (t.dm_members ?? []).map((m: any) => m.user_id);
      return ids.length === 2 && ids.includes(person.id) && ids.includes(me.id);
    });
    if (existing) {
      setSelected({ kind: "dm", id: existing.id, name: person.full_name, personId: person.id });
      return;
    }
    // Create with a client-side id: the row isn't SELECTable until the
    // membership rows exist, so we can't use insert().select() here.
    const threadId = crypto.randomUUID();
    const { error: tErr } = await supabase
      .from("dm_threads")
      .insert({ id: threadId, business_id: me.business_id });
    if (tErr) {
      setError(tErr.message);
      return;
    }
    const { error: mErr } = await supabase.from("dm_members").insert([
      { thread_id: threadId, user_id: me.id },
      { thread_id: threadId, user_id: person.id },
    ]);
    if (mErr) {
      setError(mErr.message);
      return;
    }
    setSelected({ kind: "dm", id: threadId, name: person.full_name, personId: person.id });
  }

  if (!configured) {
    return (
      <section className="screen">
        <ScreenHead
          eyebrow="Communication"
          title="Channels, DMs, and presence."
          sub="Connect Supabase (see SETUP.md) to enable live chat."
        />
        <div className="setup-banner">
          <span>⚑</span>
          <span>Supabase isn&apos;t connected — chat runs once you go live.</span>
        </div>
      </section>
    );
  }

  const onlineCount = online.size;

  return (
    <section className="screen">
      <ScreenHead
        eyebrow="Communication"
        title="Live channels, DMs, and presence."
        sub="Messages are stored in your database and update in real time. Green dots show who is online right now."
        status={
          <>
            <Pill tone="success">{onlineCount} online</Pill>
            <Pill tone="lav">{channels.length} channels</Pill>
          </>
        }
      />

      {error && (
        <div className="auth-error" style={{ marginBottom: 14 }}>
          {error}
        </div>
      )}

      <div className="chat">
        <aside className="chat-side">
          <div className="channel-label">Channels</div>
          {channels.map((c) => (
            <button
              key={c.id}
              className={`channel${selected?.kind === "channel" && selected.id === c.id ? " active" : ""}`}
              onClick={() => setSelected({ kind: "channel", id: c.id, name: c.name })}
            >
              {c.visibility === "private" ? `🔒 ${c.name}` : `# ${c.name}`}
            </button>
          ))}
          <button className="channel" onClick={createChannel}>
            <span style={{ color: "var(--copper)", fontWeight: 600 }}>＋</span> Create channel
          </button>
          <div className="channel-label">Direct messages</div>
          {people.map((p) => (
            <button
              key={p.id}
              className={`channel${selected?.kind === "dm" && selected.personId === p.id ? " active" : ""}`}
              onClick={() => openDm(p)}
              style={{ display: "flex", alignItems: "center", gap: 8 }}
            >
              <span className={`presence-dot${online.has(p.id) ? "" : " off"}`} />
              {p.full_name}
            </button>
          ))}
          {people.length === 0 && (
            <div className="meta" style={{ padding: "0 10px" }}>
              Invite teammates to start a DM.
            </div>
          )}
        </aside>

        <section className="chat-mid">
          <div className="chat-head">
            <div>
              <h3>
                {selected
                  ? selected.kind === "channel"
                    ? `#${selected.name}`
                    : selected.name
                  : "Select a conversation"}
              </h3>
              <p>
                {selected?.kind === "dm"
                  ? `Private one-to-one conversation${online.has(selected.personId) ? " · online now" : ""}`
                  : "Company-wide updates, quick decisions, and daily coordination."}
              </p>
            </div>
            {me && <Pill tone="success">Signed in as {me.name}</Pill>}
          </div>
          <div className="messages">
            {messages.length === 0 && (
              <div className="meta" style={{ textAlign: "center", marginTop: 20 }}>
                No messages yet — say hello 👋
              </div>
            )}
            {messages.map((m) => {
              const author = m.sender?.full_name ?? "Unknown";
              return (
                <div key={m.id} className="message">
                  <Avatar name={author} />
                  <div>
                    <div className="msg-top">
                      <strong>{author}</strong>
                      <span className="msg-time">{fmtTime(m.created_at)}</span>
                    </div>
                    <div className="bubble">{m.body}</div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEnd} />
          </div>
          <form className="compose" onSubmit={send}>
            <div className="compose-box">
              <span>＋</span>
              <input
                placeholder={
                  selected
                    ? selected.kind === "channel"
                      ? `Message #${selected.name}...`
                      : `Message ${selected.name}...`
                    : "Select a conversation"
                }
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={!selected}
                aria-label="Message"
              />
              <button className="send" type="submit" disabled={!selected || !text.trim()}>
                Send
              </button>
            </div>
          </form>
        </section>

        <aside className="chat-info">
          <div className="card-head">
            <div>
              <h3>Who is online</h3>
              <p>Live connection state via Realtime Presence — nothing is stored.</p>
            </div>
          </div>
          <div className="list">
            {me && (
              <div className="row">
                <span className="presence-dot" />
                <div className="grow">
                  <div className="name">{me.name} (you)</div>
                  <div className="meta">Online now</div>
                </div>
              </div>
            )}
            {people.map((p) => (
              <div key={p.id} className="row">
                <span className={`presence-dot${online.has(p.id) ? "" : " off"}`} />
                <div className="grow">
                  <div className="name">{p.full_name}</div>
                  <div className="meta">{online.has(p.id) ? "Online now" : "Offline"}</div>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}

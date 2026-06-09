"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Avatar, Pill, ScreenHead } from "@/components/ui";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";

interface ChannelRow {
  id: string;
  name: string;
  visibility: string;
}
interface MessageRow {
  id: string;
  body: string;
  created_at: string;
  sender: { full_name: string | null } | null;
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function CommunicationPage() {
  const configured = isSupabaseConfigured();
  const supabase = useMemo(() => (configured ? createClient() : null), [configured]);

  const [me, setMe] = useState<{ id: string; name: string; business_id: string } | null>(null);
  const [channels, setChannels] = useState<ChannelRow[]>([]);
  const [selected, setSelected] = useState<ChannelRow | null>(null);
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
    setSelected((cur) => cur ?? data?.[0] ?? null);
  }, [supabase]);

  const loadMessages = useCallback(
    async (channelId: string) => {
      if (!supabase) return;
      const { data, error } = await supabase
        .from("messages")
        .select("id, body, created_at, sender:profiles(full_name)")
        .eq("channel_id", channelId)
        .order("created_at", { ascending: true });
      if (error) {
        setError(error.message);
        return;
      }
      setMessages((data ?? []) as unknown as MessageRow[]);
    },
    [supabase],
  );

  // initial load: who am I + channels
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
      }
      await loadChannels();
    })();
  }, [supabase, loadChannels]);

  // load + subscribe to the selected channel
  useEffect(() => {
    if (!supabase || !selected) return;
    loadMessages(selected.id);
    const sub = supabase
      .channel(`messages:${selected.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `channel_id=eq.${selected.id}` },
        () => loadMessages(selected.id),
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
    const { error } = await supabase
      .from("messages")
      .insert({ channel_id: selected.id, sender_id: me.id, body });
    if (error) {
      setError(error.message);
      setText(body);
      return;
    }
    loadMessages(selected.id);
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
    if (data) setSelected(data as ChannelRow);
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

  return (
    <section className="screen">
      <ScreenHead
        eyebrow="Communication"
        title="Live channels and team chat."
        sub="Messages are stored in your database and update in real time."
        status={
          <>
            <Pill tone="success">Live</Pill>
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
              className={`channel${selected?.id === c.id ? " active" : ""}`}
              onClick={() => setSelected(c)}
            >
              {c.visibility === "private" ? `🔒 ${c.name}` : `# ${c.name}`}
            </button>
          ))}
          <button className="channel" onClick={createChannel}>
            <span style={{ color: "var(--copper)", fontWeight: 600 }}>＋</span> Create channel
          </button>
          <div className="channel-label">Direct messages</div>
          <div className="meta" style={{ padding: "0 10px" }}>
            One-to-one DMs are coming next.
          </div>
        </aside>

        <section className="chat-mid">
          <div className="chat-head">
            <div>
              <h3>{selected ? `#${selected.name}` : "Select a channel"}</h3>
              <p>Company-wide updates, quick decisions, and daily coordination.</p>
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
                placeholder={selected ? `Message #${selected.name}...` : "Select a channel"}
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
              <h3>Realtime chat</h3>
              <p>Messages persist in Postgres and broadcast live to everyone in the channel.</p>
            </div>
          </div>
          <div className="list">
            <div className="row">
              <span className="presence-dot" />
              <div className="grow">
                <div className="name">Live updates</div>
                <div className="meta">New messages appear without refreshing.</div>
              </div>
            </div>
            <div className="row">
              <div className="module-icon" style={{ margin: 0 }}>
                #
              </div>
              <div className="grow">
                <div className="name">Create channels</div>
                <div className="meta">Anyone in the company can start one.</div>
              </div>
            </div>
            <div className="row">
              <div className="module-icon" style={{ margin: 0 }}>
                🔒
              </div>
              <div className="grow">
                <div className="name">Private + CEO</div>
                <div className="meta">Private channels are limited by row-level security.</div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

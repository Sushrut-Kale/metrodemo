import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowBigDown, ArrowBigUp, Calendar, Compass, MessageSquare, Plus, Users } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Badge, Button, Card, Input, Select, StatusNotice, Textarea } from '@/components/ui/Primitives';
import { formatTimestamp } from '@/lib/utils';
import { nirbhayaApi } from '@/services/api';
import { useAuth } from '@/stores/authStore';

export function CommunityPage() {
  const { firebaseUser } = useAuth();
  const qc = useQueryClient();
  const [selectedComm, setSelectedComm] = useState<string>('');
  const [sortBy, setSortBy] = useState<'newest' | 'top'>('newest');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');

  const { data: communities = [] } = useQuery({
    queryKey: ['communities'],
    queryFn: () => nirbhayaApi.listCommunities(),
  });

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['posts', selectedComm, sortBy],
    queryFn: () => nirbhayaApi.listPosts(selectedComm || undefined, sortBy),
  });

  const { data: comments = [] } = useQuery({
    queryKey: ['comments', activePostId],
    queryFn: () => nirbhayaApi.listComments(activePostId!),
    enabled: Boolean(activePostId),
  });

  const targetCommunityId = selectedComm || communities[0]?.id || '';

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!targetCommunityId) {
      setFeedback('Create or select a community first.');
      return;
    }
    try {
      await nirbhayaApi.createPost({
        communityId: targetCommunityId,
        title,
        content,
        isAnonymous,
        tags: ['pune-commute'],
      });
      setTitle('');
      setContent('');
      setFeedback('Post published to community.');
      qc.invalidateQueries({ queryKey: ['posts'] });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to publish post.');
    }
  };

  const handleVote = async (postId: string, voteType: 1 | -1) => {
    setFeedback(null);
    try {
      await nirbhayaApi.votePost(postId, voteType);
      qc.invalidateQueries({ queryKey: ['posts'] });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to vote.');
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePostId || !commentText.trim()) return;
    try {
      await nirbhayaApi.createComment(activePostId, { content: commentText.trim(), isAnonymous: true });
      setCommentText('');
      qc.invalidateQueries({ queryKey: ['comments', activePostId] });
      qc.invalidateQueries({ queryKey: ['posts'] });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to post comment.');
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge tone="magenta">Community Forum</Badge>
          <h1 className="mt-1 font-display text-3xl font-extrabold">Neighbourhood &amp; Metro Threads</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Share route tips, transit schedule updates, and peer observations anonymously or by handle.
          </p>
        </div>
        <div className="flex gap-2">
          <Select aria-label="Filter community" value={selectedComm} onChange={(e) => setSelectedComm(e.target.value)}>
            <option value="">All communities</option>
            {communities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.memberCount})
              </option>
            ))}
          </Select>
          <Select aria-label="Sort posts" value={sortBy} onChange={(e) => setSortBy(e.target.value as 'newest' | 'top')}>
            <option value="newest">Newest</option>
            <option value="top">Top voted</option>
          </Select>
        </div>
      </div>

      {feedback && <StatusNotice tone="sage">{feedback}</StatusNotice>}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 h-fit space-y-4">
          <h2 className="font-display text-lg font-bold">Start a discussion</h2>
          <form onSubmit={handleCreatePost} className="space-y-3">
            <Input
              placeholder="Clear headline (min 5 chars)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              minLength={5}
              required
            />
            <Textarea
              rows={4}
              placeholder="Share lighting conditions, metro exit timings, or meetup notes…"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              minLength={10}
              required
            />
            <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
              <input type="checkbox" checked={isAnonymous} onChange={(e) => setIsAnonymous(e.target.checked)} />
              Post with masked anonymous alias
            </label>
            <Button type="submit" disabled={!firebaseUser} className="w-full">
              <Plus className="h-4 w-4" /> Publish Post
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-7 space-y-4">
          {isLoading ? (
            <Card><p className="text-sm text-[var(--text-muted)]">Loading community posts…</p></Card>
          ) : posts.length === 0 ? (
            <Card><p className="text-sm text-[var(--text-muted)]">No posts found in this circle yet.</p></Card>
          ) : (
            posts.map((post) => (
              <Card key={post.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                  <span>{post.isAnonymous ? post.anonymousAlias || 'Verified Member' : post.authorName || 'Member'}</span>
                  <span>{formatTimestamp(post.createdAt)}</span>
                </div>
                <h3 className="font-display text-lg font-bold">{post.title}</h3>
                <p className="text-sm text-[var(--text-secondary)]">{post.content}</p>
                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--border)]">
                  <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2.5 py-1">
                    <button
                      type="button"
                      aria-label="Upvote"
                      onClick={() => handleVote(post.id, 1)}
                      className="hover:text-[var(--primary)] cursor-pointer"
                    >
                      <ArrowBigUp className="h-4 w-4" />
                    </button>
                    <span className="text-xs font-bold">{post.score}</span>
                    <button
                      type="button"
                      aria-label="Downvote"
                      onClick={() => handleVote(post.id, -1)}
                      className="hover:text-[var(--emergency)] cursor-pointer"
                    >
                      <ArrowBigDown className="h-4 w-4" />
                    </button>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setActivePostId(activePostId === post.id ? null : post.id)}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>{post.commentCount} Comments</span>
                  </Button>
                </div>

                {activePostId === post.id && (
                  <div className="mt-3 space-y-3 rounded-2xl bg-[var(--surface-soft)] p-4 border border-[var(--border)]">
                    {comments.map((c) => (
                      <div key={c.id} className="border-b border-[var(--border)] pb-2 last:border-0 text-xs">
                        <span className="font-bold">{c.isAnonymous ? c.anonymousAlias || 'Member' : 'Member'}: </span>
                        <span className="text-[var(--text-secondary)]">{c.content}</span>
                      </div>
                    ))}
                    <form onSubmit={handleComment} className="flex gap-2">
                      <Input
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder="Add a supportive reply…"
                        required
                      />
                      <Button type="submit" size="sm" disabled={!firebaseUser}>
                        Reply
                      </Button>
                    </form>
                  </div>
                )}
              </Card>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export function CommutePodsPage() {
  const { firebaseUser } = useAuth();
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [originName, setOriginName] = useState('Shivajinagar Metro');
  const [destinationName, setDestinationName] = useState('Kothrud / Vanaz');
  const [departureTime, setDepartureTime] = useState('20:30 IST');
  const [mode, setMode] = useState<'metro' | 'walk' | 'bus' | 'cab_share'>('metro');
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data: pods = [] } = useQuery({
    queryKey: ['commute-pods'],
    queryFn: () => nirbhayaApi.listPods(),
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await nirbhayaApi.createPod({ title, originName, destinationName, departureTime, transportMode: mode, maxMembers: 6 });
      setTitle('');
      setFeedback('Commute pod created.');
      qc.invalidateQueries({ queryKey: ['commute-pods'] });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to create pod.');
    }
  };

  return (
    <DashboardLayout>
      <div>
        <Badge tone="sage">Commute Pods</Badge>
        <h1 className="mt-1 font-display text-3xl font-extrabold">Travel together along shared corridors</h1>
      </div>
      {feedback && <StatusNotice tone="sage">{feedback}</StatusNotice>}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4 h-fit">
          <h2 className="font-display text-lg font-bold">Start a Pod</h2>
          <form onSubmit={handleCreate} className="mt-3 space-y-3">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Evening Aqua Line Group" required minLength={4} />
            <Input value={originName} onChange={(e) => setOriginName(e.target.value)} placeholder="Origin station" required />
            <Input value={destinationName} onChange={(e) => setDestinationName(e.target.value)} placeholder="Destination" required />
            <Input value={departureTime} onChange={(e) => setDepartureTime(e.target.value)} placeholder="20:30 IST" required />
            <Select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>
              <option value="metro">Metro</option>
              <option value="walk">Walking Group</option>
              <option value="bus">PMPML Bus</option>
              <option value="cab_share">Shared Auto / Cab</option>
            </Select>
            <Button type="submit" disabled={!firebaseUser} className="w-full">
              <Compass className="h-4 w-4" /> Create Pod
            </Button>
          </form>
        </Card>
        <div className="lg:col-span-8 grid gap-4 sm:grid-cols-2">
          {pods.length === 0 ? (
            <Card className="sm:col-span-2"><p className="text-sm text-[var(--text-muted)]">No commute pods active yet.</p></Card>
          ) : (
            pods.map((pod) => (
              <Card key={pod.id} className="flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={pod.status === 'open' ? 'sage' : 'neutral'}>{pod.transportMode}</Badge>
                    <span className="text-xs font-semibold">{pod.memberUserIds.length}/{pod.maxMembers} riders</span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold">{pod.title}</h3>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {pod.originName} → {pod.destinationName} · {pod.departureTime}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!firebaseUser || pod.status === 'full'}
                  onClick={async () => {
                    try {
                      await nirbhayaApi.joinPod(pod.id);
                      qc.invalidateQueries({ queryKey: ['commute-pods'] });
                      setFeedback(`Joined ${pod.title}.`);
                    } catch (err) {
                      setFeedback(err instanceof Error ? err.message : 'Unable to join commute pod.');
                    }
                  }}
                >
                  {pod.status === 'full' ? 'Pod Full' : 'Join Pod'}
                </Button>
              </Card>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export function EventsPage() {
  const { firebaseUser } = useAuth();
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [locationName, setLocationName] = useState('Deccan Metro Station Gate 2');
  const [description, setDescription] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data: events = [] } = useQuery({
    queryKey: ['events'],
    queryFn: () => nirbhayaApi.listEvents(),
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const start = new Date(Date.now() + 86_400_000).toISOString();
    const end = new Date(Date.now() + 90_000_000).toISOString();
    try {
      await nirbhayaApi.createEvent({
        title,
        description,
        locationName,
        latitude: 18.5159,
        longitude: 73.8388,
        startTime: start,
        endTime: end,
        capacity: 30,
      });
      setTitle('');
      setDescription('');
      setFeedback('Event scheduled.');
      qc.invalidateQueries({ queryKey: ['events'] });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to create event.');
    }
  };

  return (
    <DashboardLayout>
      <div>
        <Badge tone="magenta">Meetups &amp; Safety Audits</Badge>
        <h1 className="mt-1 font-display text-3xl font-extrabold">Community Events</h1>
      </div>
      {feedback && <StatusNotice tone="sage">{feedback}</StatusNotice>}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4 h-fit">
          <h2 className="font-display text-lg font-bold">Organise Meetup</h2>
          <form onSubmit={handleCreate} className="mt-3 space-y-3">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Streetlight Walk Audit" required minLength={5} />
            <Input value={locationName} onChange={(e) => setLocationName(e.target.value)} placeholder="Location" required />
            <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Walk objectives & meeting spot…" required minLength={10} />
            <Button type="submit" disabled={!firebaseUser} className="w-full">
              <Calendar className="h-4 w-4" /> Create Event
            </Button>
          </form>
        </Card>
        <div className="lg:col-span-8 space-y-4">
          {events.map((ev) => (
            <Card key={ev.id} className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <Badge tone="sage">{ev.registeredCount}/{ev.capacity} registered</Badge>
                <h3 className="mt-2 font-display text-lg font-bold">{ev.title}</h3>
                <p className="text-xs text-[var(--text-muted)]">{ev.locationName} · {formatTimestamp(ev.startTime)}</p>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">{ev.description}</p>
              </div>
              <Button
                size="sm"
                variant="plum"
                disabled={!firebaseUser}
                onClick={async () => {
                  try {
                    await nirbhayaApi.registerForEvent(ev.id);
                    qc.invalidateQueries({ queryKey: ['events'] });
                    setFeedback(`Registered for ${ev.title}.`);
                  } catch (err) {
                    setFeedback(err instanceof Error ? err.message : 'Unable to register for event.');
                  }
                }}
              >
                RSVP
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}

export function MessagesPage() {
  const { firebaseUser } = useAuth();
  const qc = useQueryClient();
  const [selectedConv, setSelectedConv] = useState<string | null>(null);
  const [recipientId, setRecipientId] = useState('');
  const [text, setText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data: conversations = [] } = useQuery({
    queryKey: ['conversations', firebaseUser?.uid],
    queryFn: () => nirbhayaApi.listConversations(),
    enabled: Boolean(firebaseUser),
  });

  const activeId = selectedConv || conversations[0]?.id || null;

  const { data: messages = [] } = useQuery({
    queryKey: ['messages', activeId],
    queryFn: () => nirbhayaApi.listMessages(activeId!),
    enabled: Boolean(firebaseUser && activeId),
  });

  const handleStartChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientId.trim()) return;
    try {
      const conv = await nirbhayaApi.createConversation({
        type: 'direct',
        title: `Circle chat with ${recipientId.trim()}`,
        participantUserIds: [recipientId.trim()],
      });
      setRecipientId('');
      setSelectedConv(conv.id);
      qc.invalidateQueries({ queryKey: ['conversations'] });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to start conversation.');
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !text.trim()) return;
    try {
      await nirbhayaApi.sendMessage({ conversationId: activeId, text: text.trim() });
      setText('');
      qc.invalidateQueries({ queryKey: ['messages', activeId] });
      qc.invalidateQueries({ queryKey: ['conversations'] });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to send message.');
    }
  };

  return (
    <DashboardLayout>
      <div>
        <Badge tone="lavender">Direct &amp; Circle Messaging</Badge>
        <h1 className="mt-1 font-display text-3xl font-extrabold">Messages</h1>
      </div>
      {feedback && <StatusNotice tone="amber">{feedback}</StatusNotice>}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4 space-y-4">
          <form onSubmit={handleStartChat} className="flex gap-2">
            <Input value={recipientId} onChange={(e) => setRecipientId(e.target.value)} placeholder="Peer UID or handle" />
            <Button type="submit" size="sm" disabled={!firebaseUser}>New</Button>
          </form>
          <div className="space-y-2">
            {conversations.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No conversations yet.</p>
            ) : (
              conversations.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setSelectedConv(conv.id)}
                  className={`w-full rounded-2xl border p-3 text-left text-xs cursor-pointer ${
                    activeId === conv.id ? 'border-[var(--primary)] bg-[var(--surface-elevated)]' : 'border-[var(--border)]'
                  }`}
                >
                  <p className="font-bold">{conv.title || 'Circle Thread'}</p>
                  <p className="mt-0.5 text-[var(--text-muted)] truncate">{conv.lastMessage?.text || 'No messages yet'}</p>
                </button>
              ))
            )}
          </div>
        </Card>

        <Card className="lg:col-span-8 flex flex-col justify-between min-h-[360px]">
          <div className="space-y-3 overflow-y-auto max-h-[360px]">
            {messages.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">Select or create a conversation to message your trusted circle.</p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                    m.senderId === firebaseUser?.uid
                      ? 'ml-auto bg-[var(--plum-cta)] text-[var(--on-plum-cta)]'
                      : 'bg-[var(--surface-elevated)] text-[var(--text)]'
                  }`}
                >
                  <p>{m.text}</p>
                  <span className="mt-1 block text-[10px] opacity-70">{formatTimestamp(m.createdAt)}</span>
                </div>
              ))
            )}
          </div>
          <form onSubmit={handleSend} className="mt-4 flex gap-2 border-t border-[var(--border)] pt-4">
            <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message…" disabled={!activeId} />
            <Button type="submit" disabled={!activeId || !firebaseUser}>Send</Button>
          </form>
        </Card>
      </div>
    </DashboardLayout>
  );
}

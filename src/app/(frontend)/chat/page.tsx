import React from 'react'
import { auth } from '@/lib/auth'
import { ChatPanel } from '@/components/chat'

export const metadata = { title: 'Community Chat — WFM Labs Hub' }
export const dynamic = 'force-dynamic'

export default async function ChatPage() {
  const session = await auth()
  const isAuthenticated = !!session?.user?.payloadMemberId

  return (
    <div style={{ maxWidth: '72rem', margin: '0 auto', padding: '2rem 1rem 4rem' }}>
      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1
          style={{
            fontSize: 'clamp(1.5rem, 3vw, 2rem)',
            fontWeight: 800,
            marginBottom: '0.5rem',
          }}
        >
          Community Chat
        </h1>
        <p style={{ fontSize: '0.9375rem', color: 'var(--fg-muted)', margin: 0 }}>
          {isAuthenticated
            ? 'Real-time community channel — powered by Ably'
            : 'Sign in to join the conversation'}
        </p>
      </div>

      {/* Chat */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr',
          gap: '1.5rem',
          alignItems: 'start',
        }}
      >
        {/* Chat Panel */}
        {isAuthenticated ? (
          <ChatPanel
            channel="community:general"
            style={{ height: 'calc(100vh - 14rem)', minHeight: '500px' }}
          />
        ) : (
          <div
            style={{
              padding: '3rem 2rem',
              textAlign: 'center',
              border: '1px dashed var(--border)',
              borderRadius: 'var(--radius-lg)',
              background: 'var(--bg-card)',
            }}
          >
            <p style={{ fontSize: '1rem', fontWeight: 500, marginBottom: '0.75rem' }}>
              Join the conversation
            </p>
            <p style={{ fontSize: '0.875rem', color: 'var(--fg-muted)', marginBottom: '1.25rem' }}>
              Sign in to chat with the community and interact with AI agents in real time.
            </p>
            <a
              href="/login"
              style={{
                display: 'inline-block',
                padding: '0.5rem 1.25rem',
                background: '#22d3ee',
                color: '#0b1120',
                borderRadius: '0.5rem',
                fontWeight: 600,
                fontSize: '0.875rem',
                textDecoration: 'none',
              }}
            >
              Sign In
            </a>
          </div>
        )}
      </div>
    </div>
  )
}

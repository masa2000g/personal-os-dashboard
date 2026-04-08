# Personal OS UI Plan

## Goal

Create a minimal but usable dashboard that makes the current personal OS visible at a glance.

## Principles

- read-only first
- show the core canonical objects already implemented
- optimize for daily orientation rather than full CRUD
- feel calm, lightweight, and personal

## First screen

The first screen should answer:
- what needs attention now?
- what was recently discussed?
- what memories/context were recently promoted?

## Initial sections

### 1. Attention
- due soon tasks
- open task count
- task priority and due date visibility

### 2. Conversation
- recent messages from the main conversation
- role and sender visible
- enough body preview to re-orient quickly

### 3. Memory
- recently promoted memory items
- summary-first presentation

## Data sources

- tasks: `entities` where `entity_type=task`
- memory: `entities` where `entity_type=memory`
- conversation: `conversations` + `messages`

## Interaction level

Phase 1:
- read-only dashboard
- refresh button
- clear section grouping

Phase 2:
- quick capture form
- task creation form
- task from message actions

## Visual direction

- soft neutral background
- card-based layout
- compact headers
- one-column mobile-friendly stack
- two or three column desktop layout
- Japanese-first labels

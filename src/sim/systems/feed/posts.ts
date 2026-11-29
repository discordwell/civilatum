import type { GameState, Post, PostCategory } from '../../types'
import type { PostDef } from '../../../content/types'
import { randInt } from '../../rng'
import { emit, newId } from '../../util'
import { fill, type Slots } from './content'
import { FEED_TUNING as T } from './tuning'

type RegularCategory = Exclude<PostCategory, 'radar'>

/** The category whose likes a post rolls: its own, or for a signal post the noise it hides in. */
export function likesCategory(p: Pick<Post, 'category'>): RegularCategory {
  return p.category === 'radar' ? 'neutral' : p.category
}

export type NewPost = Pick<Post, 'handle' | 'name' | 'text' | 'category'> & { about?: Post['about']; likes?: number }

/** Put a post at the top of the feed. Likes are rolled for its category unless given. */
export function addPost(s: GameState, p: NewPost): Post {
  const post = place(s, p, s.clock.minute)
  emit(s, { type: 'postAdded', postId: post.id, category: post.category })
  return post
}

/** A post that was already there when you sat down: stamped `minute`, and raising no event (nothing chimes). */
export function addOldPost(s: GameState, p: NewPost, minute: number): Post {
  return place(s, p, minute)
}

function place(s: GameState, p: NewPost, minute: number): Post {
  const post: Post = { ...p, id: newId(s, 'post'), day: s.clock.day, minute, likes: p.likes ?? rollLikes(s, likesCategory(p)) }
  s.feed.posts.unshift(post)
  if (s.feed.posts.length > T.maxPosts) s.feed.posts.pop()
  s.feed.unread = Math.min(s.feed.unread + 1, s.feed.posts.length) // the badge never counts posts that scrolled away
  return post
}

/** Post a content entry with its template slots filled. */
export function postContent(s: GameState, def: PostDef, slots?: Slots): Post {
  return addPost(s, { handle: fill(s, def.handle), name: fill(s, def.name), text: fill(s, def.text, slots), category: def.category, about: def.about })
}

function rollLikes(s: GameState, category: RegularCategory): number {
  const [lo, hi] = T.likes[category]
  const scale = category === 'snark' || category === 'incident' ? 1 + s.job.heatStage : category === 'hype' ? 1 + s.project.tier / 2 : 1
  return Math.round(randInt(s, lo, hi) * scale)
}

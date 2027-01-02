import type { Looks } from '@far-afield/drawing/person'
import { startersIn } from '@far-afield/game/clothes'
import { button, el } from '@far-afield/ui/dom'
import type { Acted } from '../device/saves.ts'
import { problemOf } from './api.ts'
import { type Beginning, townBehind } from './behind.ts'
import type { Surface } from './canvas.ts'
import type { Context } from './context.ts'
import { maker, startIn } from './maker.ts'
import { profileForm } from './profile.ts'
import { moveTo } from './providers/direct.ts'
import type { Sheet } from './sheet.ts'
import { startPicker } from './starts.ts'

/** The first few minutes: what the game is, who they are, and where they start. */
export function begin(
  context: Omit<Context, 'me'>,
  sheet: Sheet,
  surface: Surface,
  /** They have other games, so they might change their mind about a new one */
  hasOthers: boolean,
): Promise<Acted & { beginning: Beginning }> {
  const { api, home, guide, who } = context
  const looks: Looks = startIn(startersIn(guide.world.kit)[0])
  const behind = townBehind(context, surface, looks)
  // So that they can begin in any of them at once. If it can't, it comes when they do
  void home.ready(guide.starts.map(({ town }) => town.id)).catch(() => {})
  const over = (...panels: Node[]) =>
    el('div', { className: 'starting' }, behind.element, ...panels)
  return new Promise((resolve) => {
    let started = false
    const closed = () => {
      // There's no game behind this yet, so it comes straight back
      if (!started) queueMicrotask(welcome)
    }
    /** The town with them in it, and the words and buttons in a panel */
    const open = (title: string, children: (Node | false)[], back?: () => void) => {
      const step = el('div', { className: 'step' }, ...children)
      sheet.open(title, [over(el('div', { className: 'set-up' }, step))], {
        back,
        closed,
        wide: true,
      })
      behind.far()
    }

    function welcome() {
      open('Welcome to Far Afield', [
        el('p', {
          textContent: `${who.own ? '' : `Hello, ${who.name}. `}You’re a wildlife photographer with a simple camera, ${guide.world.rewards.start} coins and a lot of ground to cover. Find animals in the UK and Kenya, photograph them, and sell your pictures to pay for better kit and longer journeys.`,
        }),
        el('p', {
          textContent: 'It’s free, there’s nothing to buy with real money, and it saves as you go.',
        }),
        who.own
          ? button('Make your profile', naming, 'main')
          : button('Make your character', character, 'main'),
        // Nothing's been kept yet, so the title comes back with the games they had
        hasOthers && button('Back to your games', () => location.reload()),
      ])
    }

    /** Only for someone playing on their own. Anyone who signed in brought a name with them. */
    function naming() {
      open(
        'Make your profile',
        [
          el('p', { textContent: 'What should we call you?' }),
          profileForm(who, 'Make your character', character),
          el('p', {
            className: 'soft',
            textContent:
              'Other players see it on the leaderboard, so a nickname is best. There’s no account, email or password, and you can change your name later in the settings.',
          }),
          button('I already have a game', returning),
        ],
        welcome,
      )
    }

    /** Get back a game from another device, or from before this browser forgot it. */
    function returning() {
      const field = el('input', { type: 'text', autocomplete: 'off', spellcheck: false })
      const problem = el('p', { className: 'problem' })
      problem.setAttribute('role', 'status')
      const form = el(
        'form',
        { className: 'profile', noValidate: true },
        el('label', {}, 'Your save key', field),
        problem,
        button('Get my game', () => form.requestSubmit(), 'main'),
      )
      form.onsubmit = (event) => {
        event.preventDefault()
        problem.textContent = 'Looking for your game…'
        moveTo(api, field.value).catch((error) => {
          problem.textContent = problemOf(error)
        })
      }
      open(
        'Get your game back',
        [
          el('p', {
            textContent:
              'On the device you played on before, open the menu, then Backup and restore. Your save key is there.',
          }),
          form,
        ],
        naming,
      )
    }

    function character() {
      sheet.open(
        'Make your character',
        [over(maker(context, behind, looks, [button('Choose where to start', town, 'main')]))],
        { back: who.own ? naming : welcome, closed, wide: true },
      )
    }

    function town() {
      const picker = startPicker(
        context,
        behind,
        async (id) => {
          const answer = await home.begin({ town: id, looks, waited: behind.begin().waited })
          started = true
          sheet.close()
          resolve({ ...answer, beginning: behind.begin() })
        },
        problemOf,
      )
      sheet.open('Where do you want to start?', [picker.element], {
        back: character,
        closed,
        wide: true,
        onAction: picker.onAction,
      })
      behind.far()
    }

    welcome()
  })
}

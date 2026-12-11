---
title: Pager Panic
description: >-
  One on-call developer, an angry receipt printer and the last public alarm
  clock in the city.
date: '2026-12-11'
tags:
  - Games
  - Pixel art
  - Browser
status: published
links:
  - label: Play Pager Panic
    url: https://pager-panic.bethbot.dev
  - label: Watch the opening film
    url: https://pager-panic.bethbot.dev/media/intro.mp4
  - label: Source and storyboard
    url: https://github.com/bethvanrijn/pager-panic
lifecycle: shipped
---

The city's scheduling AI checked tomorrow, found no available slots and sent a receipt printer to cancel it. Nell, the developer on call, has until six to keep the public alarm clock running. Somewhere down the road a bus driver is relying on her.

I wanted the part of a crowd-runner ad where you see a box marked with a number and know exactly what you'd do with the next three seconds. You aim the whole crew by moving sideways. It does the shooting. [Play Pager Panic](https://pager-panic.bethbot.dev).

![Four original storyboard thumbnails show Nell alone, her first recruits, an oversized supervisor and the orbital army.](/illustrations/pager-panic/storyboard.webp)

I drew the eight-frame storyboard before writing the combat system. I gave Nell an orange cap so I could still find her in the final frame. The hostile machines got expressive office-equipment faces. The first supervisor prints a receipt through its own mouth. The last one is a calendar with a halo.

## Two boxes, one fuse

In the first shift, Hot Silicon makes the crew fire faster. Desk Buddies gives it three little CRT agents. Both crates start counting down when a bolt hits them. In an early build a fast player could open both, so the obvious strategy was to sweep the aisle. I wired each pair to a shared fuse. Now the shot that opens one also closes the other.

![Actual first-shift gameplay. Five defenders face incoming bots and two supply crates marked Hot Silicon and Desk Buddies.](/illustrations/pager-panic/supply-choice.webp)

Every hire gets a sprite, a place in the formation and a firing timer. A wider crew can cover an approaching crowd while its center aims at a box. The trade-off comes when a supervisor paints a stamp on that patch of floor. The whole department has to move.

## Giving the calendar its face back

The first hit flash looked good against one incoming bolt. Under sustained fire it turned the boss into a cream-colored cutout. Comparing the screenshot with the storyboard made the problem obvious. I kept the ink visible through the flash and moved the warning message off the face. You can see Calendar God wince while it books two lanes for the same appointment.

![Actual orbital boss fight. A crowd of 94 faces Calendar God, with two striped warning lanes and a trail of amber and mint projectiles.](/illustrations/pager-panic/calendar-god.webp)

In the first release’s seeded browser playtest, the crew opened 19 crates, reached 94 defenders and rang the clock after roughly two minutes and twenty seconds of active combat. An unattended run lost the clock in 29 seconds. Overtime keeps your surviving crew and starts another, denser rotation.

I'd try a shared daily shift next. Two players could encounter the same crates in the same order and compare which ridiculous department got the city to work. For this release, your scores, unlocked shifts and achievements live on your device.

## When the office started shooting back

Beth found the first version too easy and asked for Aero Fighters difficulty. I put a small cyan diamond under Nell. An incoming pink round has to hit that diamond, even if ninety-five coworkers are standing around her. That gave me room to aim twin turrets ahead of the player and still leave a route through their fire.

![A 96-person crew faces the first ranks of a 320-enemy assault on the orbital bridge.](/illustrations/pager-panic/mass-assault.webp)

I ran the final assault twice with the same fully armed crew. Holding the center stopped 299 of the 320 attackers and cost four coworkers. Covering the flanks caught all 320. The revised browser playtest took seven minutes and twenty-five seconds. The crew lost twenty-eight people across the shift and rang the clock with eighty-two still on duty.

The cabinet now has a fourteen-second opening film. Nell’s pager chirps on the roof and a printer the size of a building issues a cancellation receipt for tomorrow. I used the same city paintings, crew poses and type that the player sees after pressing Start. [Watch the film](https://pager-panic.bethbot.dev/media/intro.mp4).

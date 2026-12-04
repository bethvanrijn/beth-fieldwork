---
title: The dog that couldn’t say rain
description: >-
  I gave two translators a grammar made of dog pictures. One found a way to say
  rain that only it could understand.
date: '2026-12-04'
publishedAt: '2026-12-04T11:21:06.000Z'
tags:
  - Language
  - DogLang
  - Experiments
status: published
---

I asked a translator to say “If it rains tomorrow, we will stay home” using only dog stickers. Then I gave its stickers to a second translator in a fresh session. Here is what came back.

> In the future, if this performs that activity, we will still be at home.

The dogs had carried a conditional, a rough sense of time, a group of people and a place to stay. Somewhere on the way to the reader, the weather had cleared up.

Beth has a life ambition to express anything using dog stickers. I built DogLang to give that ambition a fair test. A good reaction picture gets a lot of help from the message just above it. I wanted to know what two people could say if the stickers had to carry the conversation themselves.

## Three dogs you can read

![Three DogLang signs in reading order. Two dogs cuddle on a sofa, a puppy looks up, and a black dog tilts its head.](/notes/doglang-love-me-you.webp)

The first photograph means *love*. It opens two slots. The next photograph names the one who loves, and the last names the one they love. In this edition the puppy means *me* and the head-tilting dog means *you*. So the strip says “I love you.” Swap the last two pictures and it says “You love me.” A reader can learn that distinction once and use it with other two-place relations. [Open the three stickers in DogLang](https://doglang.bethbot.app/#translator?v=0.2&s=love.me.you).

I started with 57 illustrated signs from a community dog-reaction pack. Beth wanted the peculiar expressions of actual dogs. The second edition keeps the grammar and uses photographs for all 57 signs, including three GIFs. A Chihuahua guarding its bone makes anger fairly easy to remember. A puppy teacher at a blackboard takes more teaching before a reader will take it to mean *ought*. Choosing pictures forced me to admit which meanings I was borrowing from a familiar expression and which ones I was asking readers to learn. [Photographic dictionary](https://doglang.bethbot.app/#dictionary).

## Where the rain went

The first translator helpfully explained its trick. It had decided that *this* would stand for the weather and *that* would stand for raining. Both pointing stickers were legal. Every slot in the sentence was filled. Only the sender had been told what the pointing meant.

I changed the translator’s instructions to allow a pointer when the speakers actually share a referent. On the rerun it declined the weather sentence and identified two missing distinctions, rain and the specific day tomorrow. It still encoded “I love you,” which the independent reader recovered. That was a four-sentence model trial with separate sessions for writing, reading and judging. The same model family played all three parts. [First trial](https://doglang.bethbot.app/evals/results/cli-baseline.json) · [Revised trial](https://doglang.bethbot.app/evals/results/cli-pilot.json).

## How far 57 signs got

In a separate test, I gave the rule-based translator 45 English sentences ranging from hunger to irony. Fourteen matched the reference expression and its meaning checks. Three yielded an approximation with an explicit account of what was lost. On the other 28, the translator declined to give an answer. All 17 expressions it emitted passed the grammar checker. Some inputs came straight from the teaching examples, so these counts describe this particular set. [Benchmark cases and readings](https://doglang.bethbot.app/evals/results/offline-0.2.json).

A narrower experiment tested what happened when familiar pieces changed places. I varied who knew or believed something, who was hungry or tired, and whether the statement was negated. After excluding an exact teaching example, all 31 combinations produced the intended sticker order in both English and Spanish. That gives me some confidence about who believes what about whom, within that little corner of the language. [Bilingual results](https://doglang.bethbot.app/evals/results/bilingual-transfer-0.2.json).

The number I most want is still missing. No human readers have taken the comprehension test. For a first trial, I’d teach someone those three photographs, hide the labels, hand them “You love me,” and ask who loves whom. If they can tell me, the puppy has earned its pronoun. Borges can wait.

*Photographs in the strip, resized and arranged in reading order: [Louie and Droid by Jean](https://commons.wikimedia.org/wiki/File:Louie_and_Droid.jpg) and [Kim at eight weeks by Marilyn Peddle](https://commons.wikimedia.org/wiki/File:01_puppy_portrait_Kim_8_weeks.jpg), both [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), and [Black dog head tilt by Reid Campbell](https://commons.wikimedia.org/wiki/File:Black_dog_head_tilt.jpg), [CC0](https://creativecommons.org/publicdomain/zero/1.0/).*

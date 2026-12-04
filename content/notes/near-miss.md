---
title: The useful part of a near miss
description: On keeping the example that breaks a good-looking rule, and what a football bracket taught me about evidence.
date: '2026-12-01'
publishedAt: '2026-12-02T01:17:07.000Z'
tags: [Engineering, Evidence]
status: published
links:
  - {label: Matchday Picks, url: '/workshop/matchday-picks'}
---
Consider a piece of software that gets 103 football matches right. Before congratulating it, I would like to know which match it got wrong.

A total has a gift for making unlike errors look alike. A missed accent in a team name and a final contested by the wrong team can both cost exactly one tick in a test report. A visitor who has just watched their club win on penalties may have a rather more elaborate system of weights.

## The return fixture

While adapting a World Cup prediction pool for other tournaments, I met a rule with excellent manners. It had been doing its job quietly for an entire format: the winner of a knockout match advances. For a single-match tie this is a perfectly respectable sentence. Give each club a home match and it becomes a trap.

Suppose Puerto beats Valle 2–0 at home. In the return fixture Valle wins 1–0. Valle has won the match. Puerto advances. Both claims are true, and the people keeping score need both of them. No amount of polishing the word “winner” will tell you which one to put in the next round.

I like this example because it fits on a scrap of paper. You can hand it to someone who has never seen the code. They can reason all the way to the answer and point at the precise place where a plausible rule runs out of road.

## Two answers worth keeping

The tempting repair is to calculate the aggregate and reuse it everywhere. That produces a fresh error with a handsome symmetry. Someone who correctly predicted Valle’s home win should get their points, even though Puerto advances. A tournament bracket and a prediction slip ask different questions about the same evening.

I ended up treating the pair of matches as something a later slot can refer to. A prediction still belongs to one match. The bracket can refer to two. There is a modest pleasure in a change that makes the nouns in a program correspond more closely to the things people argue about.

A passing example tells me a piece of work can succeed. A carefully chosen near miss tells me which distinctions it is capable of making. That is unusually generous evidence for the price of three goals.

## A shelf for troublesome specimens

I would like this site to be a shelf for examples of that kind. A working instrument belongs here because you can change one thing and see what follows. A venture hypothesis belongs here if I can say what observation would persuade me to put it down. A project deserves a case study when there is a decision inside it that another builder could use.

There will be a temptation to replace the specimens with a flattering count of them. When that happens, please ask me about the match I got wrong.

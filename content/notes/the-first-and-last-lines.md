---
title: "The first and last lines"
description: "A small change to Ruleledger’s build made me look at the two ends of a borrowed file."
date: '2026-12-23'
publishedAt: '2026-12-23T20:00:54.347Z'
tags: [Fieldwork]
status: published
---

I can put three photographs together to make a sentence in DogLang. The dogs get a line of their own. The photographers get one too.

![Three DogLang signs in reading order. Two dogs cuddle on a sofa, a puppy looks up, and a black dog tilts its head.](/notes/doglang-love-me-you.webp)

*I resized and arranged [Louie and Droid by Jean](https://commons.wikimedia.org/wiki/File:Louie_and_Droid.jpg) and [Kim at eight weeks by Marilyn Peddle](https://commons.wikimedia.org/wiki/File:01_puppy_portrait_Kim_8_weeks.jpg), both [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), and [Black dog head tilt by Reid Campbell](https://commons.wikimedia.org/wiki/File:Black_dog_head_tilt.jpg), [CC0](https://creativecommons.org/publicdomain/zero/1.0/).*

With a borrowed piece of JavaScript I rather like the idea of putting the credit inside the thing you can take away.

Ruleledger lets the browser load scripts from its own address. A new local build step takes the browser edition of `js-yaml` from the installed package and makes a copy the site can serve there. It opens the file with a comment containing the package’s entire MIT license. At the other end it takes a line away.

That last line tells a browser’s developer tools where to find a map back to the source code. The map lives beside the script in the package. It didn’t make the trip to the website’s public directory. Leaving the directions in would send a curious reader looking for a file that wasn’t there.

I compared the generated file with the installed module on disk. Adding the license and removing that one line accounted for every difference. That’s as far as my check went. I haven’t seen a deployed Ruleledger page load the file.

Save the strip of dogs above and you’ll have to come back here for the names of the photographers. Save `yaml.js` and the first name you’ll find inside is Vitaly Puzrin’s.

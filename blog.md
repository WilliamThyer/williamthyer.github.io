---
title: Blog
permalink: /blog/
redirect_from: /tags/
---

# Blog

<ul class="posts">
{% for post in site.posts %}<li><a href="{{ post.url }}">{{ post.title }}</a> <time datetime="{{ post.date | date: '%Y-%m' }}">{{ post.date | date: "%B %Y" }}</time></li>
{% endfor %}</ul>

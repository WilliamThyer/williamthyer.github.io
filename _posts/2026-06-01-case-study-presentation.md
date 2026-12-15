---
title: "Two rules for presenting a product data science case study"
date: 2026-06-01
permalink: /posts/2026/6/case-study-presentation/
tags:
  - data science
  - interviews
  - advice
---

_This advice is my opinion only. It doesn't reflect my current or past employers._

## Two Rules

1. Justify every decision using the business context.
2. Explain how your work will make or save money.

## Intro

I've been an interviewer on a lot of take home case study presentations, and the best ones generally follow these two rules.

Frame your entire presentation around the business problem. That will almost always include this question: "How will this project help make money or save money?" Everything else flows from this question. Describe the current state, why there's a problem, what you'll do to fix it, and the expected impact.

It can be useful to estimate the monetary impact, but you often won't have all of the necessary information. Just make reasonable assumptions and explain yourself. Showing the thought process is often more important than the final number.

**Presentation Tip:** Respect the framing of the case study, or any other provided rules. You should make very different presentations depending on whether your audience is executive leadership, non-technical stakeholders, or other data scientists. Also, don't go over time.

## Exploratory Data Analysis

Don't add superfluous plots and analyses just to show you did your "due diligence". EDA should be used for framing the problem and explaining your solution thought process. There may be fundamental summary statistics that you want to include, but make sure they support your story. The more complex the analysis, the stronger the justification you need for including it. Otherwise you're just adding clutter.

**Presentation Tip:** If you use Matplotlib defaults, your plots will look ugly and generic, and the fonts will be too small. At a minimum, I recommend importing Seaborn and using `seaborn.set_theme(context='talk', style='whitegrid')`.

## Modeling and Evaluation

Make sure that you tie your modeling evaluation metrics back to the business application. AUC is a great metric for measuring overall performance, but you have to go a layer deeper. Maybe true positives save money and false positives cost money or represent some risk. Maybe false negatives cannot be above a certain percentage.

For example, let's say that you are doing a case study for an e-commerce company where you have trained a model to predict if a refund request is valid. If the model approves a request, the refund is automatically issued. The model's AUC = 0.9 and the False Discovery Rate (the percentage of approved refunds that were actually invalid) = 10%. Whether that's good or bad depends entirely on the context in which the model will be applied.

The benefit of your model is reducing operational cost by issuing a refund without a costly customer support call. The risk is issuing refunds that shouldn't be issued (false positives). If you assume that the average support call costs $15 and the average refund is $45, you can estimate the expected monetary value of your model per 1,000 automated refunds.

### Benefit

- Customer support calls prevented = 1,000 (every automated refund skips the call, even the false positives)
- Savings from prevented support calls = 1,000 × $15 = $15,000

### Risk

- False approvals = 1,000 × FDR = 100
- Cost from bad refunds = 100 × $45 = $4,500

### Net Savings

- $15,000 − $4,500 = **$10,500 saved per 1,000 automated refunds**

At 10,000 annual refunds, your model would save the company $105,000. Can you see how saving $105,000 per year is a clearer conclusion, rather than stating that the AUC = 0.90? Show that you know how to think about your model in the context of the business!

Using this framing _also_ gives you a good way to choose your threshold (don't just stick with default thresholds!). The model's break-even point is FDR × $45 = $15, so it's still a net positive as long as FDR < 33%. And if you want to dig deeper and start routing refunds intelligently (e.g. >$100 refunds skip the model and go straight to human customer support), this gives you a good starting point.

![Line chart of net savings per 1,000 automated refunds. Savings fall from $15,000 at a 0% False Discovery Rate to $10,500 at 10%, break even at 33%, and turn negative beyond that](/images/case_study/breakeven.webp)

**Presentation Tip:** My eyes will glaze over if you include a slide with screenshots of model evaluation tables and then begin to list the metrics. Lead with the business impact slide and put the full metric tables in a backup slide if you want!

## Follow-Ups and Implementation

You may want to include considerations for putting your model into production. That would probably include beta testing, incremental/shadow launches, monitoring in production, and possibly analyses or ideas that you want to do before launching. However, another important piece here is how you would non-technically communicate to other teams and stakeholders.

**How does your model work?** Imagine an executive leader with subject-matter expertise and AI skepticism asks you, "I don't understand how the information that your model uses is relevant. How is the model making decisions?" You need to be able to answer this non-technically and technically.

**Why should it be trusted?** Explain the steps you'll take to prevent unintended consequences of your model. Explain the trade-offs and risks you identified (false positives, fairness issues, data drift) and how deployment plans, monitoring, audits, or further evaluations would address them.

**What is the projected impact?** I'll say this again, nobody cares if your model has an AUC of 0.9. What's really important is what your model is going to do for the company. Decide on the one fact that you want the audience to walk away remembering (and that shouldn't be a raw model performance metric!!)

## Conclusions

Everybody knows how to do EDA, engineer some features, and fit a few models. And it is possible to stand out by being particularly thoughtful with your analyses, features, or cross-validation methods. But more often than not, being rock solid with all of that stuff is just the foundation. If you really want to blow the interviewers away, demonstrate that you have the ability to think clearly about the actual problem, the business, and why your solution matters.

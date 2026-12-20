# Customer Conversations — ModelMath

## Conversation 1

- **Name:** Om Lakade
- **Role:** Full Stack Developer (Coditas)
- **Company stage:** Mid-sized IT services company
- **Approximate monthly LLM spend:** ₹3,000–₹4,000
- **Date:** 19/12/2026

### Notes

I spoke with Om about how developers use AI models in their regular development work. We discussed how most developers choose a model based on its performance and how comfortable they are working with it. Once a model is integrated into a project, they usually don't spend much time checking whether another model could provide similar results at a lower cost.

We also discussed API costs and how they can increase when an application starts getting more users. One thing that came up was repeated prompts and sending the same context again and again. This can increase token usage unnecessarily. We talked about prompt caching and how it could help reduce those costs.

He also felt that comparing prices across different providers is not always convenient. Having a tool that shows the estimated monthly cost before choosing a model would make the decision easier.

### Direct quotes (paraphrased)

1. "We generally go with the model that gives us good results. We don't always check other options."
2. "When API usage increases, the cost can become a concern."
3. "If we can compare the pricing in one place, it would save some time."

### Most surprising thing they said

Developers don't always realize how much repeated context and unnecessary token usage can affect API costs.

### What it changed in the product

It reinforced the need to show caching as a separate cost-saving option instead of focusing only on switching to cheaper models.

---

## Conversation 2

- **Name:** Vedant Damedhar
- **Role:** Software Developer (TSL)
- **Company stage:** Software development / technology company
- **Approximate monthly LLM spend:** ₹2,500–₹4,000
- **Date:** 19/12/2026

### Notes

I had a conversation with Vedant about model selection and how developers decide which AI model to use for different tasks. We discussed how not every task needs an expensive or highly capable model. For example, simple text processing or basic responses might work perfectly fine with a smaller model.

The main challenge is knowing which alternative is worth trying. There are multiple providers, different pricing structures, and separate input and output token costs. Checking everything manually takes time, especially when a developer is already busy building the application.

We also discussed how difficult it can be to estimate monthly API expenses during development. Usually, developers have an idea of how many requests their application might make, but they don't always convert that into an actual monthly cost.

I felt that a simple comparison tool could be useful here, especially if it shows the expected cost and potential savings without requiring developers to understand every pricing detail.

### Direct quotes (paraphrased)

1. "For simple tasks, I don't think we always need the most expensive model."
2. "Checking the pricing of every provider manually is time-consuming."
3. "It would be useful if we could see the estimated cost before integrating a model."

### Most surprising thing they said

The cheapest model is not necessarily the right choice. Developers also need to consider whether the model can handle the actual task properly.

### What it changed in the product

This supported adding model comparisons for each workload, showing the top three options instead of recommending only the cheapest model.

---

## Conversation 3

- **Name:** Vivek Kamble
- **Role:** Software Developer (Rudransh Infotech)
- **Company stage:** Small IT services and software development company
- **Approximate monthly LLM spend:** Not disclosed
- **Date:** 19/12/2026

### Notes

I spoke with Vivek about using AI APIs in application development and whether developers think about optimization from the beginning of a project.

We discussed how the first priority is usually getting the application working properly. Developers focus on integrating the API, testing the responses, and completing the required features. Cost optimization often comes later, when usage starts increasing or the application moves towards production.

Another thing we discussed was the difficulty of understanding token usage. Not every developer regularly tracks how many input and output tokens their application consumes, which makes monthly cost estimation difficult.

He also brought up the importance of keeping things simple. Developers don't want to spend too much time entering complicated details just to understand their API expenses. A straightforward tool where they can describe their workload and get an estimated cost would be more convenient.

This conversation made me think about developers working on smaller projects who may not have a dedicated person monitoring AI expenses.

### Direct quotes (paraphrased)

1. "Initially, we focus more on making the application work properly."
2. "Cost becomes important when the application starts getting more usage."
3. "A simple way to calculate the expected API cost would be helpful."

### Most surprising thing they said

Cost optimization is something developers often think about after building the application, rather than during the initial development stage.

### What it changed in the product

It supported the plain-English workload input feature. Developers can describe their usage instead of manually entering every token detail. The What If section also helps them understand how different changes can affect their costs.
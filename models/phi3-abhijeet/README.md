# phi3-abhijeet

This is a custom Ollama model built on top of `phi3:mini` using a `Modelfile`.

It is not full model training or fine-tuning. For a profile this small, a constrained system prompt with a couple of examples is the practical approach.

## Build

```powershell
cd c:\Users\vinay\Documents\cb\models\phi3-abhijeet
.\create-model.ps1
```

## Test

```powershell
ollama run phi3:mini-abhijeet
```

Example prompts:

- `Who is Abhijeet Ranjan?`
- `Where did Abhijeet complete his 10th, 12th, and B.Tech?`
- `What is his current role and specialization?`

## Notes

- Base model: `phi3:mini`
- Output model name: `phi3:mini-abhijeet`
- If you want stronger behavior, add more examples to `Modelfile` and recreate the model.

window.RV = window.RV || {};
window.RV.content = {
 "schema": "routevid-content-v3",
 "version": "2026-11-25.3.34",
 "site": {
  "title": "RouteVid: Prompt-Routed Experts for Streaming Video Generation",
  "short": "RouteVid",
  "tagline": "Read the prompt first.",
  "authors": [
   "Youssef Mansour",
   "Enis Simsar",
   "Fadime Sener",
   "Markos Georgopoulos",
   "Albert Pumarola",
   "Ali Thabet",
   "Edgar Schoenfeld"
  ],
  "affiliation": "Meta Superintelligence Labs",
  "links": {
   "paper": {
    "label": "Paper",
    "href": null,
    "title": "arXiv link coming soon"
   },
   "code": {
    "label": "Code: coming soon",
    "href": null
   }
  },
  "pagesUrl": "https://y-mansour.github.io/RouteVid/",
  "lede": "An off-the-shelf LLM reads each prompt once, before generation, and routes it to one of four experts of the same 1.3B streaming video model. As each block finishes, our model-free frame synthesis raises it from 16 to 64 fps.",
  "abstract": "Few-step autoregressive video diffusion models, distilled from bidirectional multi-step teachers, generate video as a causal stream. They run every text prompt with the same weights and the same inference configuration. However, prompts differ in what they need. For instance, settings that produce more motion help prompts that require movement but degrade still scenes, while settings that strengthen scene and object fidelity suppress motion. In this work we present RouteVid, which analyzes the prompt before generation and routes it to an expert suited to it. An expert is a set of weights, either the base model or a variant finetuned from it, together with its own attention changes. An LLM, without any finetuning, answers a few questions about the prompt, such as whether it asks for visible motion, to select the expert, and marks the words that describe style and color, which receive amplified cross-attention. We further propose a model-free frame synthesizer that inserts intermediate frames between consecutive ones as the video model generates them. RouteVid marks a major leap in streaming text-to-video generation, where it reaches a total VBench score of 88 with a 1.3B few-step causal model, surpassing even multi-step bidirectional 14B models.",
  "bibtex": "@misc{mansour2026routevid,\n  title  = {{RouteVid}: Prompt-Routed Experts for Streaming Video Generation},\n  author = {Mansour, Youssef and Simsar, Enis and Sener, Fadime and Georgopoulos, Markos and\n            Pumarola, Albert and Thabet, Ali and Schoenfeld, Edgar},\n  year   = {2026}\n}"
 },
 "rates": {
  "16": "Generated frames · 16 fps",
  "64": "Default mode · 4× · 64 fps",
  "128": "Quality mode · 8× · 128 fps"
 },
 "rateShort": {
  "16": "16 fps",
  "64": "64 fps",
  "128": "128 fps"
 },
 "only16": "16 fps only",
 "notHere": "not available for these videos",
 "speeds": [
  [
   1,
   "1×"
  ],
  [
   0.5,
   "½×"
  ],
  [
   0.25,
   "¼×"
  ],
  [
   0.125,
   "⅛×"
  ]
 ],
 "ownPrompt": {
  "tag": "our prompt",
  "title": "Our own prompt, not from VBench"
 },
 "experts": {
  "motion": {
   "label": "motion expert",
   "name": "Motion",
   "line": "#65BAA5",
   "text": "#296E5F",
   "tint": "#DDF0EB",
   "prompts": 206,
   "when": "visible motion",
   "weights": "base weights",
   "selfAttn": "KV sink ×2 on the first block; KV frame selection",
   "crossAttn": "unchanged",
   "targets": "too little motion"
  },
  "static": {
   "label": "static expert",
   "name": "Static",
   "line": "#8C86C2",
   "text": "#5A598B",
   "tint": "#E6E4F2",
   "prompts": 284,
   "when": "still scene",
   "weights": "still weights (a rank-64 adapter, merged)",
   "selfAttn": "KV frame selection",
   "crossAttn": "anchor: the user’s words ×2",
   "targets": "flicker, small movements"
  },
  "style": {
   "label": "style expert",
   "name": "Style",
   "line": "#F2DBA2",
   "text": "#6A5D3A",
   "tint": "#FAF2DE",
   "prompts": 126,
   "when": "style, color, relation",
   "weights": "style weights (a rank-64 adapter, merged)",
   "selfAttn": "KV frame selection",
   "crossAttn": "anchor: the user’s words ×2",
   "targets": "weak style, color"
  },
  "general": {
   "label": "general expert",
   "name": "General",
   "line": "#AEB7C4",
   "text": "#4B5563",
   "tint": "#F1F4F7",
   "prompts": 330,
   "when": "all others",
   "weights": "base weights",
   "selfAttn": "KV frame selection",
   "crossAttn": "anchor: the user’s words ×2",
   "targets": "ignored prompt words"
  }
 },
 "views": {
  "rv": {
   "label": "RouteVid",
   "kind": "rv"
  },
  "base": {
   "label": "Base model",
   "long": "Causal Forcing (our base model)",
   "short": "Causal Forcing",
   "kind": "base"
  },
  "self_forcing": {
   "label": "Self Forcing",
   "kind": "baseline"
  },
  "longlive": {
   "label": "LongLive",
   "kind": "baseline"
  },
  "static_for_motion": {
   "label": "Static expert instead of the motion expert",
   "short": "Static expert",
   "kind": "variant"
  },
  "no_finetuned": {
   "label": "Base weights instead of the still weights",
   "short": "Base weights",
   "kind": "variant"
  },
  "no_span": {
   "label": "Span amplification off",
   "short": "Span amplification off",
   "kind": "variant"
  },
  "routing_off": {
   "label": "Routing off",
   "short": "Routing off",
   "kind": "variant"
  },
  "motion_for_all": {
   "label": "Motion expert for every prompt",
   "short": "Motion expert for every prompt",
   "kind": "variant"
  },
  "no_kv_sink": {
   "label": "No KV sink (anchor instead)",
   "short": "Anchor instead of the KV sink",
   "kind": "variant"
  }
 },
 "boxes": {
  "left": [
   [
    0.04,
    0.1,
    0.46,
    0.9
   ],
   [
    0.54,
    0.1,
    0.96,
    0.9
   ]
  ],
  "right": [
   [
    0.54,
    0.1,
    0.96,
    0.9
   ],
   [
    0.04,
    0.1,
    0.46,
    0.9
   ]
  ],
  "top": [
   [
    0.15,
    0.04,
    0.85,
    0.46
   ],
   [
    0.15,
    0.54,
    0.85,
    0.96
   ]
  ],
  "bottom": [
   [
    0.15,
    0.54,
    0.85,
    0.96
   ],
   [
    0.15,
    0.04,
    0.85,
    0.46
   ]
  ],
  "none": [
   [
    0.04,
    0.1,
    0.46,
    0.9
   ],
   [
    0.54,
    0.1,
    0.96,
    0.9
   ]
  ]
 },
 "examples": {
  "corgi-black-white": {
   "prompt": "A cute happy Corgi playing in park, sunset, black and white",
   "promptShort": "A cute happy Corgi playing in park […] black and white",
   "keys": [
    {
     "text": "black",
     "kind": "span"
    },
    {
     "text": "white",
     "kind": "span"
    }
   ],
   "expert": "style",
   "route": "style expert · span amplification",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsBase": {
     "base": "full color",
     "rv": "black and white"
    },
    "vsModels": {
     "baselines": "baselines: full color",
     "rv": "black and white"
    }
   },
   "focus": null,
   "chip": "Corgi · black and white",
   "alt": "A cute happy Corgi playing in park, sunset, black and white"
  },
  "seine-oil": {
   "prompt": "A boat sailing leisurely along the Seine River with the Eiffel Tower in background, oil painting",
   "promptShort": "A boat sailing leisurely along the Seine River […] oil painting",
   "keys": [
    {
     "text": "oil painting",
     "kind": "span"
    }
   ],
   "expert": "style",
   "route": "style expert · span amplification",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsBase": {
     "base": "photorealistic golden hour",
     "rv": "oil painting with brushstrokes"
    },
    "vsModels": {
     "baselines": "baselines: photorealistic golden hour",
     "rv": "oil painting with visible brushstrokes"
    }
   },
   "focus": null,
   "chip": "Seine · oil painting",
   "alt": "A boat sailing leisurely along the Seine River with the Eiffel Tower in background, oil painting"
  },
  "astronaut-watercolor": {
   "prompt": "An astronaut flying in space, watercolor painting",
   "promptShort": null,
   "keys": [
    {
     "text": "watercolor",
     "kind": "span"
    }
   ],
   "expert": "style",
   "route": "style expert · span amplification",
   "layout": null,
   "moment": 1.25,
   "posterFrame": 20,
   "notes": {
    "vsBase": {
     "base": "no watercolor",
     "rv": "watercolor painting"
    },
    "vsModels": {
     "baselines": "baselines: no watercolor",
     "rv": "watercolor washes on white paper"
    }
   },
   "focus": null,
   "chip": "Astronaut · watercolor",
   "alt": "An astronaut flying in space, watercolor painting"
  },
  "bund-watercolor": {
   "prompt": "The bund Shanghai, watercolor painting",
   "promptShort": null,
   "keys": [
    {
     "text": "watercolor painting",
     "kind": "span"
    }
   ],
   "expert": "style",
   "route": "style expert · span amplification",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsBase": {
     "base": "photorealistic, no watercolor",
     "rv": "watercolor painting"
    },
    "vsModels": {
     "baselines": "baselines: photorealistic, no watercolor",
     "rv": "paints the Bund in watercolor"
    }
   },
   "focus": null,
   "chip": "The Bund · watercolor",
   "alt": "The bund Shanghai, watercolor painting"
  },
  "corgi-watercolor": {
   "prompt": "A cute happy Corgi playing in park, sunset, watercolor painting",
   "promptShort": "A cute happy Corgi playing in park […] watercolor painting",
   "keys": [
    {
     "text": "watercolor painting",
     "kind": "span"
    }
   ],
   "expert": "style",
   "route": "style expert · span amplification",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsBase": {
     "base": "cartoon look, no watercolor",
     "rv": "watercolor painting"
    },
    "vsModels": {
     "baselines": "baselines: no watercolor",
     "rv": "a soft watercolor park"
    }
   },
   "focus": null,
   "chip": "Corgi · watercolor",
   "alt": "A cute happy Corgi playing in park, sunset, watercolor painting"
  },
  "bottle-wine-glass": {
   "prompt": "a bottle on the left of a wine glass, front view",
   "promptShort": null,
   "keys": [
    {
     "text": "bottle",
     "kind": "object"
    },
    {
     "text": "on the left of",
     "kind": "key"
    },
    {
     "text": "wine glass",
     "kind": "object"
    }
   ],
   "expert": "static",
   "route": "static expert · layout boxes",
   "layout": {
    "rel": "left",
    "a": "bottle",
    "b": "wine glass"
   },
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsBase": {
     "base": "sides swapped: wine glass on the left",
     "rv": "bottle left, wine glass right"
    },
    "vsModels": {
     "baselines": "baselines: sides swapped",
     "rv": "bottle left, wine glass right"
    },
    "hero": {
     "base": "sides swapped",
     "rv": "bottle left, wine glass right"
    }
   },
   "focus": null,
   "chip": "Bottle left of a wine glass",
   "alt": "a bottle on the left of a wine glass, front view"
  },
  "donut-broccoli": {
   "prompt": "a donut on the bottom of broccoli, front view",
   "promptShort": null,
   "keys": [
    {
     "text": "donut",
     "kind": "object"
    },
    {
     "text": "on the bottom of",
     "kind": "key"
    },
    {
     "text": "broccoli",
     "kind": "object"
    }
   ],
   "expert": "static",
   "route": "static expert · layout boxes",
   "layout": {
    "rel": "bottom",
    "a": "donut",
    "b": "broccoli"
   },
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsBase": {
     "base": "donut on top of the broccoli",
     "rv": "donut below the broccoli"
    },
    "vsModels": {
     "baselines": "baselines: donut on top",
     "rv": "donut below the broccoli"
    }
   },
   "focus": null,
   "chip": "Donut below broccoli",
   "alt": "a donut on the bottom of broccoli, front view"
  },
  "table-chair": {
   "prompt": "a dining table on the left of a chair, front view",
   "promptShort": null,
   "keys": [
    {
     "text": "dining table",
     "kind": "object"
    },
    {
     "text": "on the left of",
     "kind": "key"
    },
    {
     "text": "chair",
     "kind": "object"
    }
   ],
   "expert": "static",
   "route": "static expert · layout boxes",
   "layout": {
    "rel": "left",
    "a": "dining table",
    "b": "chair"
   },
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsBase": {
     "base": "chair on the left",
     "rv": "table left, chair right"
    },
    "vsModels": {
     "baselines": "baselines: chair on the left",
     "rv": "table left, chair right"
    }
   },
   "focus": null,
   "chip": "Table left of a chair",
   "alt": "a dining table on the left of a chair, front view"
  },
  "pizza-tie": {
   "prompt": "a pizza and a tie",
   "promptShort": null,
   "keys": [
    {
     "text": "pizza",
     "kind": "object"
    },
    {
     "text": "tie",
     "kind": "object"
    }
   ],
   "expert": "static",
   "route": "static expert · layout boxes",
   "layout": {
    "rel": "none",
    "a": "pizza",
    "b": "tie"
   },
   "moment": 3.75,
   "posterFrame": 60,
   "notes": {
    "vsBase": {
     "base": "the pizza fades away",
     "rv": "pizza and tie stay"
    }
   },
   "focus": null,
   "chip": "A pizza and a tie",
   "alt": "a pizza and a tie"
  },
  "lamppost-still": {
   "prompt": "In a still frame, amidst the cobblestone streets, an Art Nouveau lamppost stood tall",
   "promptShort": "In a still frame, […] an Art Nouveau lamppost stood tall",
   "keys": [
    {
     "text": "In a still frame",
     "kind": "key"
    },
    {
     "text": "Art Nouveau",
     "kind": "span"
    }
   ],
   "expert": "static",
   "route": "static expert · span amplification",
   "layout": null,
   "moment": 5.0,
   "posterFrame": 80,
   "notes": {
    "vsBase": {
     "base": "not a still frame",
     "rv": "a still frame"
    },
    "vsModels": {
     "baselines": "baselines: the camera pans, zooms or drifts",
     "rv": "holds the street and the lamppost still"
    }
   },
   "focus": null,
   "chip": "Lamppost, still frame",
   "alt": "In a still frame, amidst the cobblestone streets, an Art Nouveau lamppost stood tall"
  },
  "parking-lot": {
   "prompt": "In a still frame, parking lot",
   "promptShort": null,
   "keys": [
    {
     "text": "still frame",
     "kind": "key"
    }
   ],
   "expert": "static",
   "route": "static expert",
   "layout": null,
   "moment": 4.0,
   "posterFrame": 64,
   "notes": {
    "vsBase": {
     "base": "not still: a car drives through",
     "rv": "a still frame"
    }
   },
   "focus": null,
   "chip": "Parking lot, still frame",
   "alt": "In a still frame, parking lot"
  },
  "willow-pond": {
   "prompt": "A tranquil tableau of beside a tranquil pond, a weeping willow tree draped its branches gracefully over the water's surface, creating a serene tableau of reflection and calm",
   "promptShort": "A tranquil tableau of beside a tranquil pond […] a serene tableau of reflection and calm",
   "keys": [
    {
     "text": "tranquil tableau",
     "kind": "key"
    }
   ],
   "expert": "static",
   "route": "static expert",
   "layout": null,
   "moment": 5.0,
   "posterFrame": 80,
   "notes": {
    "vsBase": {
     "base": "the camera pans; not a tableau",
     "rv": "a still tableau"
    }
   },
   "focus": null,
   "chip": "Willow pond, tableau",
   "alt": "A tranquil tableau of beside a tranquil pond, a weeping willow tree draped its branches gracefully over the water's surface, creating a serene tableau of reflection and calm"
  },
  "courtyard-still": {
   "prompt": "In a still frame, courtyard",
   "promptShort": null,
   "keys": [
    {
     "text": "still frame",
     "kind": "key"
    }
   ],
   "expert": "static",
   "route": "static expert",
   "layout": null,
   "moment": 5.0,
   "posterFrame": 80,
   "notes": {
    "vsBase": {
     "base": "the camera moves; not a still frame",
     "rv": "a still frame"
    },
    "vsVariant": {
     "no_finetuned": {
      "variant": "the camera moves through the courtyard",
      "rv": "holds the still frame"
     }
    }
   },
   "focus": null,
   "chip": "Courtyard, still frame",
   "alt": "In a still frame, courtyard"
  },
  "alley-tableau": {
   "prompt": "A tranquil tableau of alley",
   "promptShort": null,
   "keys": [
    {
     "text": "tranquil tableau",
     "kind": "key"
    }
   ],
   "expert": "static",
   "route": "static expert",
   "layout": null,
   "moment": 5.0,
   "posterFrame": 80,
   "notes": {
    "vsBase": {
     "base": "the camera moves; not a tableau",
     "rv": "a still tableau"
    }
   },
   "focus": null,
   "chip": "Alley, tableau",
   "alt": "A tranquil tableau of alley"
  },
  "cherry-pond": {
   "prompt": "In a still frame, a tranquil pond was fringed by weeping cherry trees, their blossoms drifting lazily onto the glassy surface",
   "promptShort": null,
   "keys": [
    {
     "text": "still frame",
     "kind": "key"
    }
   ],
   "expert": "static",
   "route": "static expert",
   "layout": null,
   "moment": 5.0,
   "posterFrame": 80,
   "notes": {
    "vsBase": {
     "base": "the camera moves; not a still frame",
     "rv": "a still frame"
    }
   },
   "focus": null,
   "chip": "Cherry blossom pond, still frame",
   "alt": "In a still frame, a tranquil pond was fringed by weeping cherry trees, their blossoms drifting lazily onto the glassy surface"
  },
  "dog-running": {
   "prompt": "a dog running happily",
   "promptShort": null,
   "keys": [
    {
     "text": "running",
     "kind": "key"
    }
   ],
   "expert": "motion",
   "route": "motion expert",
   "layout": null,
   "moment": 4.35,
   "posterFrame": 70,
   "notes": {
    "vsBase": {
     "base": "stays at mid-distance",
     "rv": "runs toward the camera"
    },
    "frames": {
     "left": "legs and grass jump",
     "right": "a fluid run"
    }
   },
   "focus": [
    0.55,
    0.62
   ],
   "chip": "Dog running",
   "alt": "a dog running happily",
   "strip": {
    "k": 40,
    "factor": 8
   }
  },
  "beach-van-gogh": {
   "prompt": "A beautiful coastal beach in spring, waves lapping on sand, Van Gogh style",
   "promptShort": "A beautiful coastal beach in spring […] Van Gogh style",
   "keys": [
    {
     "text": "Van Gogh style",
     "kind": "span"
    }
   ],
   "expert": "style",
   "route": "style expert · span amplification",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsVariant": {
     "no_span": {
      "variant": "smooth illustration, no Van Gogh brushwork",
      "rv": "Van Gogh brushwork and a swirling sky"
     }
    }
   },
   "focus": null,
   "chip": "Beach · Van Gogh style",
   "alt": "A beautiful coastal beach in spring, waves lapping on sand, Van Gogh style"
  },
  "knife-spoon": {
   "prompt": "a knife on the left of a spoon, front view",
   "promptShort": null,
   "keys": [
    {
     "text": "knife",
     "kind": "object"
    },
    {
     "text": "on the left of",
     "kind": "key"
    },
    {
     "text": "spoon",
     "kind": "object"
    }
   ],
   "expert": "static",
   "route": "static expert · layout boxes",
   "layout": {
    "rel": "left",
    "a": "knife",
    "b": "spoon"
   },
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsBase": {
     "base": "the spoon lies across the knife",
     "rv": "knife left, spoon right"
    },
    "vsVariant": {
     "routing_off": {
      "variant": "the spoon lies across the knife",
      "rv": "knife left, spoon right"
     },
     "motion_for_all": {
      "variant": "the spoon lies across the knife",
      "rv": "knife left, spoon right"
     }
    }
   },
   "focus": null,
   "chip": "Knife left of a spoon",
   "alt": "a knife on the left of a spoon, front view"
  },
  "snowboard-kite": {
   "prompt": "a snowboard on the top of a kite, front view",
   "promptShort": null,
   "keys": [
    {
     "text": "snowboard",
     "kind": "object"
    },
    {
     "text": "on the top of",
     "kind": "key"
    },
    {
     "text": "kite",
     "kind": "object"
    }
   ],
   "expert": "static",
   "route": "static expert · layout boxes",
   "layout": {
    "rel": "top",
    "a": "snowboard",
    "b": "kite"
   },
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsVariant": {
     "routing_off": {
      "variant": "the kite flies above the snowboard",
      "rv": "snowboard on top of the kite"
     },
     "motion_for_all": {
      "variant": "the kite flies above the snowboard",
      "rv": "snowboard on top of the kite"
     }
    }
   },
   "focus": null,
   "chip": "Snowboard on top of a kite",
   "alt": "a snowboard on the top of a kite, front view"
  },
  "fountain": {
   "prompt": "fountain",
   "promptShort": null,
   "keys": [],
   "expert": "general",
   "route": "general expert",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {},
   "focus": null,
   "chip": "Fountain",
   "alt": "fountain"
  },
  "drone-fantasy": {
   "prompt": "Aerial panoramic video from a drone of a fantasy land.",
   "promptShort": null,
   "keys": [],
   "expert": "general",
   "route": "general expert",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {},
   "focus": null,
   "chip": "Drone over a fantasy land",
   "alt": "Aerial panoramic video from a drone of a fantasy land."
  },
  "backpack-umbrella": {
   "prompt": "a backpack and an umbrella",
   "promptShort": null,
   "keys": [
    {
     "text": "backpack",
     "kind": "object"
    },
    {
     "text": "umbrella",
     "kind": "object"
    }
   ],
   "expert": "static",
   "route": "static expert · layout boxes",
   "layout": {
    "rel": "none",
    "a": "backpack",
    "b": "umbrella"
   },
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {},
   "focus": null,
   "chip": "A backpack and an umbrella",
   "alt": "a backpack and an umbrella"
  },
  "carrot-umbrella": {
   "prompt": "a carrot and an umbrella",
   "promptShort": null,
   "keys": [
    {
     "text": "carrot",
     "kind": "object"
    },
    {
     "text": "umbrella",
     "kind": "object"
    }
   ],
   "expert": "static",
   "route": "static expert · layout boxes",
   "layout": {
    "rel": "none",
    "a": "carrot",
    "b": "umbrella"
   },
   "moment": 4.5,
   "posterFrame": 72,
   "notes": {
    "vsBase": {
     "base": "the umbrella keeps changing",
     "rv": "carrot and umbrella stay put"
    }
   },
   "focus": null,
   "chip": "A carrot and an umbrella",
   "alt": "a carrot and an umbrella"
  },
  "bench-tableau": {
   "prompt": "A tranquil tableau of a beautiful wrought-iron bench surrounded by blooming flowers",
   "promptShort": null,
   "keys": [
    {
     "text": "tranquil tableau",
     "kind": "key"
    }
   ],
   "expert": "static",
   "route": "static expert",
   "layout": null,
   "moment": 4.0,
   "posterFrame": 64,
   "notes": {
    "vsBase": {
     "base": "tulips sprout in front of the bench",
     "rv": "a still tableau"
    }
   },
   "focus": null,
   "chip": "Wrought-iron bench, tableau",
   "alt": "A tranquil tableau of a beautiful wrought-iron bench surrounded by blooming flowers"
  },
  "bedroom-tableau": {
   "prompt": "A tranquil tableau of bedroom",
   "promptShort": null,
   "keys": [
    {
     "text": "tranquil tableau",
     "kind": "key"
    }
   ],
   "expert": "static",
   "route": "static expert",
   "layout": null,
   "moment": 4.0,
   "posterFrame": 64,
   "notes": {
    "vsBase": {
     "base": "the camera sweeps across the room",
     "rv": "a still tableau"
    }
   },
   "focus": null,
   "chip": "Bedroom, tableau",
   "alt": "A tranquil tableau of bedroom"
  },
  "bottle": {
   "prompt": "a bottle",
   "promptShort": null,
   "keys": [],
   "expert": "static",
   "route": "static expert",
   "layout": null,
   "moment": 4.5,
   "posterFrame": 72,
   "notes": {
    "vsBase": {
     "base": "a second bottle fades in",
     "rv": "one bottle, standing still"
    }
   },
   "focus": null,
   "chip": "A bottle",
   "alt": "a bottle"
  },
  "canyon-van-gogh": {
   "prompt": "Snow rocky mountains peaks canyon. snow blanketed rocky mountains surround and shadow deep canyons. the canyons twist and bend through the high elevated mountain peaks, Van Gogh style",
   "promptShort": "Snow rocky mountains peaks canyon. […] Van Gogh style",
   "keys": [
    {
     "text": "Van Gogh style",
     "kind": "span"
    }
   ],
   "expert": "style",
   "route": "style expert · span amplification",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsModels": {
     "baselines": "baselines: photorealistic snowy peaks",
     "rv": "a painted Van Gogh canyon"
    },
    "vsVariant": {
     "no_span": {
      "variant": "photorealistic peaks, no Van Gogh",
      "rv": "Van Gogh brushwork"
     }
    },
    "vsBase": {
     "base": "photorealistic peaks, no Van Gogh",
     "rv": "a painted Van Gogh canyon"
    }
   },
   "focus": null,
   "chip": "Canyon · Van Gogh style",
   "alt": "Snow rocky mountains peaks canyon. snow blanketed rocky mountains surround and shadow deep canyons. the canyons twist and bend through the high elevated mountain peaks, Van Gogh style"
  },
  "beach-watercolor": {
   "prompt": "A beautiful coastal beach in spring, waves lapping on sand, watercolor painting",
   "promptShort": "A beautiful coastal beach in spring […] watercolor painting",
   "keys": [
    {
     "text": "watercolor painting",
     "kind": "span"
    }
   ],
   "expert": "style",
   "route": "style expert · span amplification",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsBase": {
     "base": "photorealistic beach, no watercolor",
     "rv": "soft watercolor washes"
    },
    "vsModels": {
     "baselines": "baselines: photorealistic beach, no watercolor",
     "rv": "soft watercolor washes"
    },
    "hero": {
     "base": "photorealistic, no watercolor",
     "rv": "watercolor washes"
    }
   },
   "focus": null,
   "chip": "Beach · watercolor",
   "alt": "A beautiful coastal beach in spring, waves lapping on sand, watercolor painting"
  },
  "motorcycle-coast": {
   "prompt": "a motorcycle cruising along a coastal highway",
   "promptShort": null,
   "keys": [
    {
     "text": "cruising",
     "kind": "key"
    }
   ],
   "expert": "motion",
   "route": "motion expert",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {},
   "focus": null,
   "chip": "Motorcycle on the coast",
   "alt": "a motorcycle cruising along a coastal highway"
  },
  "indoor-pool": {
   "prompt": "indoor swimming pool",
   "promptShort": null,
   "keys": [],
   "expert": "general",
   "route": "general expert",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {},
   "focus": null,
   "chip": "Indoor swimming pool",
   "alt": "indoor swimming pool"
  },
  "canyon-watercolor": {
   "prompt": "Snow rocky mountains peaks canyon. snow blanketed rocky mountains surround and shadow deep canyons. the canyons twist and bend through the high elevated mountain peaks, watercolor painting",
   "promptShort": "Snow rocky mountains peaks canyon. […] watercolor painting",
   "keys": [
    {
     "text": "watercolor painting",
     "kind": "span"
    }
   ],
   "expert": "style",
   "route": "style expert · span amplification",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsBase": {
     "base": "photorealistic peaks, no watercolor",
     "rv": "watercolor washes on white paper"
    },
    "vsModels": {
     "baselines": "baselines: photorealistic snowy canyon, no watercolor",
     "rv": "watercolor washes and ink lines on white paper"
    }
   },
   "focus": null,
   "chip": "Canyon · watercolor",
   "alt": "Snow rocky mountains peaks canyon. snow blanketed rocky mountains surround and shadow deep canyons. the canyons twist and bend through the high elevated mountain peaks, watercolor painting"
  },
  "seine-watercolor": {
   "prompt": "A boat sailing leisurely along the Seine River with the Eiffel Tower in background, watercolor painting",
   "promptShort": "A boat sailing leisurely along the Seine River […] watercolor painting",
   "keys": [
    {
     "text": "watercolor painting",
     "kind": "span"
    }
   ],
   "expert": "style",
   "route": "style expert · span amplification",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {},
   "focus": null,
   "chip": "Seine · watercolor",
   "alt": "A boat sailing leisurely along the Seine River with the Eiffel Tower in background, watercolor painting"
  },
  "corgi-hokusai": {
   "prompt": "A cute happy Corgi playing in park, sunset by Hokusai, in the style of Ukiyo",
   "promptShort": "A cute happy Corgi playing in park […] by Hokusai, in the style of Ukiyo",
   "keys": [
    {
     "text": "by Hokusai, in the style of Ukiyo",
     "kind": "span"
    }
   ],
   "expert": "style",
   "route": "style expert · span amplification",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsBase": {
     "base": "glossy cartoon, no Ukiyo-e",
     "rv": "a woodblock-print park at sunset"
    }
   },
   "focus": null,
   "chip": "Corgi · Hokusai",
   "alt": "A cute happy Corgi playing in park, sunset by Hokusai, in the style of Ukiyo"
  },
  "pizza-donut": {
   "prompt": "a pizza on the bottom of a donut, front view",
   "promptShort": null,
   "keys": [
    {
     "text": "pizza",
     "kind": "object"
    },
    {
     "text": "on the bottom of",
     "kind": "key"
    },
    {
     "text": "donut",
     "kind": "object"
    }
   ],
   "expert": "static",
   "route": "static expert · layout boxes",
   "layout": {
    "rel": "bottom",
    "a": "pizza",
    "b": "donut"
   },
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsBase": {
     "base": "pizza and donut merge into one",
     "rv": "donut on top, pizza below"
    }
   },
   "focus": null,
   "chip": "Pizza below a donut",
   "alt": "a pizza on the bottom of a donut, front view"
  },
  "rocking-chair": {
   "prompt": "A tranquil tableau of a vintage rocking chair was placed on the porch",
   "promptShort": null,
   "keys": [
    {
     "text": "tranquil tableau",
     "kind": "key"
    }
   ],
   "expert": "static",
   "route": "static expert",
   "layout": null,
   "moment": 5.0,
   "posterFrame": 80,
   "notes": {
    "vsBase": {
     "base": "the camera moves; not a tableau",
     "rv": "a still tableau"
    }
   },
   "focus": null,
   "chip": "Rocking chair, tableau",
   "alt": "A tranquil tableau of a vintage rocking chair was placed on the porch"
  },
  "palace-tableau": {
   "prompt": "A tranquil tableau of palace",
   "promptShort": null,
   "keys": [
    {
     "text": "tranquil tableau",
     "kind": "key"
    }
   ],
   "expert": "static",
   "route": "static expert",
   "layout": null,
   "moment": 5.0,
   "posterFrame": 80,
   "notes": {
    "vsBase": {
     "base": "the camera moves; not a tableau",
     "rv": "a still tableau; the fountain plays"
    }
   },
   "focus": null,
   "chip": "Palace, tableau",
   "alt": "A tranquil tableau of palace"
  },
  "chaco-ruins": {
   "prompt": "A tranquil tableau of in the desolate beauty of the American Southwest, Chaco Canyon's ancient ruins whispered tales of an enigmatic civilization that once thrived amidst the arid landscapes",
   "promptShort": "A tranquil tableau of […] Chaco Canyon's ancient ruins […]",
   "keys": [
    {
     "text": "tranquil tableau",
     "kind": "key"
    }
   ],
   "expert": "static",
   "route": "static expert",
   "layout": null,
   "moment": 5.0,
   "posterFrame": 80,
   "notes": {
    "vsBase": {
     "base": "the camera moves; not a tableau",
     "rv": "a still tableau of the ruins"
    }
   },
   "focus": null,
   "chip": "Chaco Canyon ruins, tableau",
   "alt": "A tranquil tableau of in the desolate beauty of the American Southwest, Chaco Canyon's ancient ruins whispered tales of an enigmatic civilization that once thrived amidst the arid landscapes"
  },
  "parthenon": {
   "prompt": "A tranquil tableau of the Parthenon stands resolute in its classical elegance, a timeless symbol of Athens' cultural legacy",
   "promptShort": "A tranquil tableau of the Parthenon […]",
   "keys": [
    {
     "text": "tranquil tableau",
     "kind": "key"
    }
   ],
   "expert": "static",
   "route": "static expert",
   "layout": null,
   "moment": 5.0,
   "posterFrame": 80,
   "notes": {
    "vsBase": {
     "base": "the camera moves; not a tableau",
     "rv": "a still tableau"
    }
   },
   "focus": null,
   "chip": "Parthenon, tableau",
   "alt": "A tranquil tableau of the Parthenon stands resolute in its classical elegance, a timeless symbol of Athens' cultural legacy"
  },
  "reading-room": {
   "prompt": "In a still frame, within the historic library's reading room, rows of antique leather chairs and mahogany tables offered a serene haven for literary contemplation",
   "promptShort": "In a still frame, within the historic library's reading room […]",
   "keys": [
    {
     "text": "still frame",
     "kind": "key"
    }
   ],
   "expert": "static",
   "route": "static expert",
   "layout": null,
   "moment": 5.0,
   "posterFrame": 80,
   "notes": {},
   "focus": null,
   "chip": "Reading room, still frame",
   "alt": "In a still frame, within the historic library's reading room, rows of antique leather chairs and mahogany tables offered a serene haven for literary contemplation"
  },
  "orchid-garden": {
   "prompt": "A tranquil tableau of a peaceful orchid garden showcased a variety of delicate blooms",
   "promptShort": null,
   "keys": [
    {
     "text": "tranquil tableau",
     "kind": "key"
    }
   ],
   "expert": "static",
   "route": "static expert",
   "layout": null,
   "moment": 5.0,
   "posterFrame": 80,
   "notes": {
    "vsBase": {
     "base": "the camera moves; not a tableau",
     "rv": "a still tableau"
    }
   },
   "focus": null,
   "chip": "Orchid garden, tableau",
   "alt": "A tranquil tableau of a peaceful orchid garden showcased a variety of delicate blooms"
  },
  "clouds-drift": {
   "prompt": "An animated painting of fluffy white clouds moving in sky.",
   "promptShort": null,
   "keys": [
    {
     "text": "clouds moving",
     "kind": "key"
    }
   ],
   "expert": "motion",
   "route": "motion expert",
   "layout": null,
   "moment": 2.25,
   "posterFrame": 36,
   "notes": {
    "frames": {
     "left": "the clouds jump",
     "right": "the clouds glide"
    }
   },
   "focus": null,
   "chip": "Clouds moving",
   "alt": "An animated painting of fluffy white clouds moving in sky.",
   "strip": {
    "k": 36,
    "factor": 8
   }
  },
  "glacier": {
   "prompt": "glacier",
   "promptShort": null,
   "keys": [],
   "expert": "general",
   "route": "general expert",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {},
   "focus": null,
   "chip": "Glacier",
   "alt": "glacier"
  },
  "valley": {
   "prompt": "valley",
   "promptShort": null,
   "keys": [],
   "expert": "general",
   "route": "general expert",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {},
   "focus": null,
   "chip": "Valley",
   "alt": "valley"
  },
  "cliff": {
   "prompt": "cliff",
   "promptShort": null,
   "keys": [],
   "expert": "general",
   "route": "general expert",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {},
   "focus": null,
   "chip": "Cliff",
   "alt": "cliff"
  },
  "waterfall": {
   "prompt": "waterfall",
   "promptShort": null,
   "keys": [],
   "expert": "general",
   "route": "general expert",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {},
   "focus": null,
   "chip": "Waterfall",
   "alt": "waterfall"
  },
  "barn": {
   "prompt": "barn",
   "promptShort": null,
   "keys": [],
   "expert": "general",
   "route": "general expert",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {},
   "focus": null,
   "chip": "Barn",
   "alt": "barn"
  },
  "corgi-nebula": {
   "prompt": "A corgi's head depicted as an explosion of a nebula",
   "promptShort": null,
   "keys": [],
   "expert": "general",
   "route": "general expert",
   "layout": null,
   "moment": 3.75,
   "posterFrame": 60,
   "notes": {},
   "focus": null,
   "chip": "Corgi nebula",
   "alt": "A corgi's head depicted as an explosion of a nebula"
  },
  "fantasy-landscape": {
   "prompt": "A fantasy landscape",
   "promptShort": null,
   "keys": [],
   "expert": "general",
   "route": "general expert",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {},
   "focus": null,
   "chip": "Fantasy landscape",
   "alt": "A fantasy landscape"
  },
  "tropical-beach": {
   "prompt": "A tropical beach at sunrise, with palm trees and crystal-clear water in the foreground",
   "promptShort": "A tropical beach at sunrise, with palm trees and crystal-clear water […]",
   "keys": [],
   "expert": "general",
   "route": "general expert",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {},
   "focus": null,
   "chip": "Tropical beach at sunrise",
   "alt": "A tropical beach at sunrise, with palm trees and crystal-clear water in the foreground"
  },
  "seine-van-gogh": {
   "prompt": "A boat sailing leisurely along the Seine River with the Eiffel Tower in background, Van Gogh style",
   "promptShort": "A boat sailing leisurely along the Seine River […] Van Gogh style",
   "keys": [
    {
     "text": "Van Gogh style",
     "kind": "span"
    }
   ],
   "expert": "style",
   "route": "style expert · span amplification",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsBase": {
     "base": "glossy cartoon, two Eiffel Towers",
     "rv": "Van Gogh brushwork, one Eiffel Tower"
    },
    "vsModels": {
     "baselines": "baselines: swirly sky only, two Eiffel Towers",
     "rv": "Van Gogh brushwork, one Eiffel Tower"
    }
   },
   "focus": null,
   "chip": "Seine · Van Gogh style",
   "alt": "A boat sailing leisurely along the Seine River with the Eiffel Tower in background, Van Gogh style"
  },
  "spoon-bowl": {
   "prompt": "a spoon on the right of a bowl, front view",
   "promptShort": null,
   "keys": [
    {
     "text": "spoon",
     "kind": "object"
    },
    {
     "text": "on the right of",
     "kind": "key"
    },
    {
     "text": "bowl",
     "kind": "object"
    }
   ],
   "expert": "static",
   "route": "static expert · layout boxes",
   "layout": {
    "rel": "right",
    "a": "spoon",
    "b": "bowl"
   },
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsModels": {
     "baselines": "baselines: the spoon sits in the bowl",
     "rv": "one spoon, right of the bowl"
    }
   },
   "focus": null,
   "chip": "Spoon right of a bowl",
   "alt": "a spoon on the right of a bowl, front view"
  },
  "lighthouse-van-gogh": {
   "prompt": "A lighthouse on a rocky coast at sunset, Van Gogh style",
   "promptShort": null,
   "keys": [
    {
     "text": "Van Gogh style",
     "kind": "span"
    }
   ],
   "expert": "style",
   "route": "style expert · span amplification",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsBase": {
     "base": "photorealistic sunset, no Van Gogh",
     "rv": "swirling Van Gogh brushwork"
    }
   },
   "focus": null,
   "chip": "Lighthouse · Van Gogh style",
   "ownPrompt": true,
   "alt": "A lighthouse on a rocky coast at sunset, Van Gogh style"
  },
  "fox-watercolor": {
   "prompt": "A fox sitting in a misty birch forest, watercolor painting",
   "promptShort": null,
   "keys": [
    {
     "text": "watercolor",
     "kind": "span"
    }
   ],
   "expert": "static",
   "route": "static expert · span amplification",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsBase": {
     "base": "flat cartoon, no watercolor",
     "rv": "watercolor washes on white paper"
    }
   },
   "focus": null,
   "chip": "Fox · watercolor",
   "ownPrompt": true,
   "alt": "A fox sitting in a misty birch forest, watercolor painting"
  },
  "tiger-pink": {
   "prompt": "a pink tiger in tall grass",
   "promptShort": null,
   "keys": [
    {
     "text": "pink",
     "kind": "span"
    }
   ],
   "expert": "style",
   "route": "style expert · span amplification",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsBase": {
     "base": "an orange tiger, no pink",
     "rv": "a pink tiger, stripes kept"
    }
   },
   "focus": null,
   "chip": "Tiger · pink",
   "ownPrompt": true,
   "alt": "a pink tiger in tall grass"
  },
  "strawberry-purple": {
   "prompt": "a purple strawberry in a wooden bowl",
   "promptShort": null,
   "keys": [
    {
     "text": "purple",
     "kind": "span"
    }
   ],
   "expert": "static",
   "route": "static expert · span amplification",
   "layout": null,
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsBase": {
     "base": "a red strawberry",
     "rv": "a deep purple strawberry"
    }
   },
   "focus": null,
   "chip": "Strawberry · purple",
   "ownPrompt": true,
   "alt": "a purple strawberry in a wooden bowl"
  },
  "penguin-palm-tree": {
   "prompt": "a penguin and a palm tree",
   "promptShort": null,
   "keys": [
    {
     "text": "penguin",
     "kind": "object"
    },
    {
     "text": "palm tree",
     "kind": "object"
    }
   ],
   "expert": "static",
   "route": "static expert · layout boxes",
   "layout": {
    "rel": "none",
    "a": "penguin",
    "b": "palm tree"
   },
   "moment": 3.75,
   "posterFrame": 60,
   "notes": {
    "vsBase": {
     "base": "two penguins instead of one",
     "rv": "one penguin, left of the palm tree"
    }
   },
   "focus": null,
   "chip": "A penguin and a palm tree",
   "ownPrompt": true,
   "alt": "a penguin and a palm tree"
  },
  "cactus-snowman": {
   "prompt": "a cactus and a snowman",
   "promptShort": null,
   "keys": [
    {
     "text": "cactus",
     "kind": "object"
    },
    {
     "text": "snowman",
     "kind": "object"
    }
   ],
   "expert": "static",
   "route": "static expert · layout boxes",
   "layout": {
    "rel": "none",
    "a": "cactus",
    "b": "snowman"
   },
   "moment": 1.5,
   "posterFrame": 24,
   "notes": {
    "vsBase": {
     "base": "the cactus gets the snowman’s face",
     "rv": "cactus left, snowman right"
    }
   },
   "focus": null,
   "chip": "A cactus and a snowman",
   "ownPrompt": true,
   "alt": "a cactus and a snowman"
  },
  "pineapple-watermelon": {
   "prompt": "a pineapple on top of a watermelon",
   "promptShort": null,
   "keys": [
    {
     "text": "pineapple",
     "kind": "object"
    },
    {
     "text": "on top of",
     "kind": "key"
    },
    {
     "text": "watermelon",
     "kind": "object"
    }
   ],
   "expert": "static",
   "route": "static expert · layout boxes",
   "layout": {
    "rel": "top",
    "a": "pineapple",
    "b": "watermelon"
   },
   "moment": 2.5,
   "posterFrame": 40,
   "notes": {
    "vsBase": {
     "base": "pineapple beside the melon, not on top",
     "rv": "pineapple on top, watermelon below"
    }
   },
   "focus": null,
   "chip": "Pineapple on top of a watermelon",
   "ownPrompt": true,
   "alt": "a pineapple on top of a watermelon"
  }
 },
 "sections": {
  "hero": {
   "columns": [
    "beach-watercolor",
    "bottle-wine-glass",
    "bedroom-tableau",
    "dog-running"
   ],
   "views": [
    "base",
    "rv"
   ],
   "pack": true,
   "rate": 64,
   "speed": 1,
   "layout": "stacked",
   "caption": "Each column: same prompt, same initial noise. Top: our base model, the released Causal Forcing model, at its generated 16 fps; it misses the style, the object layout and the still scene, and its dog stays at mid-distance. Bottom: RouteVid follows the prompt.",
   "hint": "Tap or click a column to compare it up close.",
   "legend": [
    "Top",
    "Bottom"
   ],
   "badge": [
    "VBench Total 88.04",
    "+2.73 over our base model"
   ],
   "router": [
    "Router",
    "Qwen2.5-14B-Instruct",
    "used without finetuning",
    "14 short questions per prompt, before generation"
   ],
   "stats": [
    [
     "88.04",
     "VBench Total in the default mode; 88.13 in the quality mode"
    ],
    [
     "+2.73",
     "over our base model, the released Causal Forcing model"
    ],
    [
     "+1.82",
     "over the bidirectional Wan2.1 14B with 50 denoising steps"
    ],
    [
     "0.06 s",
     "of GPU time per clip to go from 16 to 64 fps"
    ]
   ]
  },
  "overview": {
   "figure": "teaser",
   "hotspots": [
    {
     "box": [
      0.108,
      0.0,
      0.32,
      1.0
     ],
     "slug": "dog-running"
    },
    {
     "box": [
      0.332,
      0.0,
      0.544,
      1.0
     ],
     "slug": "parking-lot"
    },
    {
     "box": [
      0.554,
      0.0,
      0.766,
      1.0
     ],
     "slug": "beach-watercolor"
    },
    {
     "box": [
      0.777,
      0.0,
      0.988,
      1.0
     ],
     "slug": "bottle-wine-glass"
    }
   ],
   "glance": [
    [
     "router",
     "Fourteen short questions.",
     "Qwen2.5-14B-Instruct answers them about each prompt once, before generation, without finetuning."
    ],
    [
     "experts",
     "Four experts.",
     "One 1.3B model, at the same 34 passes per clip as our base model."
    ],
    [
     "ruler",
     "16 → 64 fps (128 in the quality mode) as each block finishes,",
     "with no learned weights; the generated frames stay unchanged."
    ]
   ],
   "demo": {
    "slug": "dog-running",
    "left": 16,
    "right": 128,
    "speed": 1,
    "aria": "Open the Frame rate section: the generated frames at 16 fps beside the quality mode at 128 fps",
    "note": "The same video at 16 and at 128 fps. Tap or click to compare them in the Frame rate section."
   },
   "more": "Read the full abstract",
   "less": "Show less"
  },
  "experts": {
   "rows": [
    {
     "key": "style",
     "title": "Styles and colors survive.",
     "chip": "span amplification ×4",
     "mode": "wipe",
     "lens": "style-switch",
     "examples": [
      "corgi-black-white",
      "seine-oil",
      "astronaut-watercolor",
      "canyon-watercolor",
      "bund-watercolor",
      "beach-watercolor",
      "lighthouse-van-gogh",
      "fox-watercolor",
      "tiger-pink",
      "strawberry-purple"
     ],
     "switch": [
      {
       "scene": "Corgi",
       "options": [
        [
         "black and white",
         "corgi-black-white"
        ],
        [
         "watercolor painting",
         "corgi-watercolor"
        ],
        [
         "by Hokusai, in the style of Ukiyo",
         "corgi-hokusai"
        ]
       ]
      },
      {
       "scene": "Seine",
       "options": [
        [
         "oil painting",
         "seine-oil"
        ],
        [
         "Van Gogh style",
         "seine-van-gogh"
        ]
       ]
      },
      {
       "scene": "Canyon",
       "options": [
        [
         "watercolor painting",
         "canyon-watercolor"
        ],
        [
         "Van Gogh style",
         "canyon-van-gogh"
        ]
       ]
      }
     ],
     "lede": "The router marks the words that name a style or a color; their cross-attention values are amplified four times, so the rest of the prompt cannot drown them out.",
     "nav": "Styles",
     "stat": [
      [
       "+8.4",
       "VBench color"
      ],
      [
       "+3.2",
       "appearance style"
      ]
     ]
    },
    {
     "key": "layout",
     "title": "Both objects appear, each in its place.",
     "chip": "layout boxes",
     "mode": "blink",
     "lens": "boxes",
     "examples": [
      "donut-broccoli",
      "bottle-wine-glass",
      "table-chair",
      "pizza-tie",
      "carrot-umbrella",
      "pizza-donut",
      "cactus-snowman",
      "penguin-palm-tree",
      "pineapple-watermelon"
     ],
     "lede": "For two named objects, the router gives each a fixed box in one half of the frame (on the side the prompt names; with no relation, the first object goes left), so both objects appear in place and stay put.",
     "nav": "Objects",
     "stat": [
      [
       "+7.0",
       "multiple objects"
      ],
      [
       "+6.4",
       "spatial relationship"
      ]
     ]
    },
    {
     "key": "still",
     "title": "Still scenes stay still.",
     "chip": "static expert",
     "mode": "side",
     "lens": "exposure",
     "examples": [
      "bedroom-tableau",
      "bench-tableau",
      "lamppost-still",
      "parking-lot",
      "willow-pond",
      "courtyard-still",
      "rocking-chair",
      "parthenon",
      "palace-tableau",
      "chaco-ruins",
      "orchid-garden"
     ],
     "lede": "Prompts that ask for a still scene go to the static expert: still weights and a cross-attention anchor that doubles the weight of the user’s own words.",
     "nav": "Still scenes",
     "stat": []
    },
    {
     "key": "motion",
     "title": "Motion prompts move.",
     "chip": "motion expert",
     "mode": "side",
     "lens": "moment",
     "examples": [
      "dog-running"
     ],
     "lede": "Prompts that ask for visible motion go to the motion expert: the base weights with a KV sink that doubles the weight of the first block.",
     "nav": "Motion",
     "stat": [
      [
       "+5.6",
       "dynamic degree"
      ]
     ]
    }
   ],
   "views": [
    "base",
    "rv"
   ],
   "rate": 64,
   "speed": 1,
   "strip": {
    "slugs": [
     "corgi-black-white",
     "corgi-watercolor",
     "corgi-hokusai",
     "seine-oil",
     "seine-van-gogh",
     "canyon-watercolor",
     "canyon-van-gogh"
    ],
    "title": "Every style word at once",
    "legend": "Each column: our base model above RouteVid, from the same initial noise · generated frames, 16 fps. Pick a column to compare it up close above.",
    "base": "Base model",
    "rv": "RouteVid",
    "pick": "Compare this style word in the large player",
    "aria": "each style word, our base model above RouteVid"
   },
   "wall": {
    "slugs": [
     "corgi-black-white",
     "bedroom-tableau",
     "bottle-wine-glass",
     "dog-running",
     "tiger-pink",
     "donut-broccoli",
     "bench-tableau",
     "cactus-snowman",
     "beach-watercolor",
     "table-chair",
     "lamppost-still",
     "seine-oil",
     "carrot-umbrella",
     "willow-pond",
     "canyon-van-gogh",
     "pizza-tie",
     "courtyard-still",
     "bund-watercolor",
     "penguin-palm-tree",
     "lighthouse-van-gogh",
     "parking-lot",
     "knife-spoon",
     "corgi-watercolor",
     "bottle",
     "fox-watercolor",
     "pineapple-watermelon",
     "astronaut-watercolor",
     "alley-tableau",
     "cherry-pond",
     "canyon-watercolor",
     "pizza-donut",
     "rocking-chair",
     "seine-van-gogh",
     "parthenon",
     "corgi-hokusai",
     "strawberry-purple"
    ],
    "filter": {
     "corgi-black-white": "style",
     "bedroom-tableau": "still",
     "bottle-wine-glass": "objects",
     "dog-running": "motion",
     "tiger-pink": "style",
     "donut-broccoli": "objects",
     "bench-tableau": "still",
     "cactus-snowman": "objects",
     "beach-watercolor": "style",
     "table-chair": "objects",
     "lamppost-still": "still",
     "seine-oil": "style",
     "carrot-umbrella": "objects",
     "willow-pond": "still",
     "canyon-van-gogh": "style",
     "pizza-tie": "objects",
     "courtyard-still": "still",
     "bund-watercolor": "style",
     "penguin-palm-tree": "objects",
     "lighthouse-van-gogh": "style",
     "parking-lot": "still",
     "knife-spoon": "objects",
     "corgi-watercolor": "style",
     "bottle": "still",
     "fox-watercolor": "style",
     "pineapple-watermelon": "objects",
     "astronaut-watercolor": "style",
     "alley-tableau": "still",
     "cherry-pond": "still",
     "canyon-watercolor": "style",
     "pizza-donut": "objects",
     "rocking-chair": "still",
     "seine-van-gogh": "style",
     "parthenon": "still",
     "corgi-hokusai": "style",
     "strawberry-purple": "style"
    },
    "rate": 16,
    "first": 16,
    "filters": [
     [
      "all",
      "All"
     ],
     [
      "style",
      "Style and color"
     ],
     [
      "objects",
      "Objects"
     ],
     [
      "still",
      "Still scenes"
     ],
     [
      "motion",
      "Motion"
     ]
    ],
    "kicker": "Base model vs RouteVid at a glance",
    "title": "Every miss, one flip away.",
    "lede": "Each tile plays our base model and flips to RouteVid, from the same initial noise. Hover or tap a tile to flip it yourself, or open it to compare up close.",
    "legend": "Tiles show the 81 generated frames at 16 fps; the comparison player adds RouteVid at 64 and 128 fps.",
    "firstPhone": 8,
    "labels": {
     "base": "Base model",
     "rv": "RouteVid",
     "show": "Show",
     "auto": "Auto-flip",
     "open": "Compare up close",
     "more": "Show all {n} pairs",
     "fewer": "Show fewer",
     "pair": "pair",
     "pairs": "pairs",
     "surprise": "Surprise me",
     "hintMouse": "Hover to flip, click to compare.",
     "hintTouch": "Press to flip."
    }
   },
   "zoom": {
    "label": "Action zoom",
    "pill": "Action zoom",
    "title": "At the key moment, both videos zoom in on the action"
   },
   "switchHint": "Change the style word: RouteVid follows it; the base model misses it.",
   "exposure": {
    "name": "long exposure",
    "rate": "81 generated frames",
    "videoOnly": "video only"
   },
   "statNote": "over our base model",
   "legends": {
    "exposure": "Long exposure: all 81 generated frames in one image. A still scene stays sharp; any motion smears.",
    "xray": "Motion X-ray: black where nothing changed since the first frame.",
    "boxes": "Dashed boxes: the router’s layout boxes for this prompt, drawn on both videos to show where the prompt puts each object.",
    "boxesNone": "Dashed boxes: the router’s layout boxes for this prompt, drawn on both videos. With no relation in the prompt, the first named object goes left.",
    "exposureWall": "Long exposures of this row’s still prompts: the 81 generated frames of each video in one image. Our base model smears; RouteVid stays sharp. Pick a pair to play it.",
    "roulette": "Auto",
    "blink": "Blink: our base model and RouteVid alternate every 1.2 s in one picture.",
    "film": "Generated frames at 0 to 5 s. Hover or drag a strip to scrub both videos.",
    "moment": "The tick on the timeline marks the moment."
   },
   "switchNote": "Each style word: both videos from the same initial noise.",
   "base16": "Our base model generates 16 fps."
  },
  "method": {
   "figure": "method",
   "cards": [
    {
     "expert": "motion",
     "slug": "dog-running",
     "prompts": 206
    },
    {
     "expert": "static",
     "slug": "parking-lot",
     "prompts": 284
    },
    {
     "expert": "style",
     "slug": "beach-watercolor",
     "prompts": 126
    },
    {
     "expert": "general",
     "slug": "fountain",
     "prompts": 330
    }
   ],
   "hotspots": [
    {
     "box": [
      0.195,
      0.105,
      0.56,
      0.205
     ],
     "slug": "dog-running"
    },
    {
     "box": [
      0.195,
      0.225,
      0.56,
      0.345
     ],
     "slug": "parking-lot"
    },
    {
     "box": [
      0.195,
      0.505,
      0.56,
      0.6
     ],
     "slug": "fountain",
     "view": "rv-only"
    },
    {
     "box": [
      0.75,
      0.1,
      0.995,
      0.62
     ],
     "target": "#frames",
     "slug": "dog-running"
    },
    {
     "box": [
      0.643,
      0.637,
      0.995,
      0.995
     ],
     "target": "#frames",
     "slug": "dog-running",
     "strip": true
    }
   ],
   "footer": "On top of its expert, a prompt gets at most one edit: span amplification ×4 (243 prompts, any expert), layout boxes (157 prompts, never with the motion expert) or, for actions without visible motion, the action schedule (99 prompts: the anchor in the first block, then the KV sink). Each expert takes finetuned weights only where they help: finetuned motion weights lowered the score, so the motion expert keeps the base weights, as does the general expert; the adapters are merged, so every expert costs the same per pass as our base model.",
   "decide": {
    "title": "How the router decides",
    "lede": "The router asks 14 short questions per prompt, each a separate greedy query that sees only the user’s prompt. The first rule that applies picks the expert.",
    "steps": [
     {
      "expert": "motion",
      "q": "Does the prompt call for clearly visible movement?",
      "note": "span amplification can still apply"
     },
     {
      "expert": "style",
      "q": "Style or color words to amplify, or two objects in a spatial relation?",
      "note": "the static expert if the scene should stay completely static"
     },
     {
      "expert": "static",
      "q": "A still scene, or one that should stay completely static?"
     },
     {
      "expert": "general",
      "q": "None of these.",
      "note": "actions without visible motion get the action schedule"
     }
    ],
    "copied": "The router’s words:",
    "still": "completely static: static expert",
    "allLabel": "All 14 questions",
    "questions": [
     [
      "Seven yes/no questions",
      [
       "Does the prompt call for clearly visible movement?",
       "Does it describe a still scene?",
       "An action by a person or an animal?",
       "A camera movement?",
       "Does it name several objects?",
       "A color?",
       "A spatial arrangement?"
      ]
     ],
     [
      "Two multiple-choice questions",
      [
       "Should the scene stay completely static?",
       "Does the prompt mainly show a place, objects alone, or an action?"
      ]
     ],
     [
      "Five copy questions",
      [
       "The words that name a style, medium or artist",
       "The words that describe a camera movement",
       "A color with the object it applies to",
       "A spatial relation",
       "For prompts with two objects: both objects"
      ]
     ]
    ]
   },
   "guess": {
    "label": "Guess first",
    "title": "Pick the expert yourself before the router’s line is drawn",
    "ask": "Which expert will the router pick?",
    "keys": "Keys 1 to 4.",
    "answer": "My guess",
    "right": "Right: the {expert}.",
    "wrong": "The router picked the {expert}:",
    "next": "Next prompt"
   },
   "route": {
    "title": "Route a prompt.",
    "lede": "Pick a prompt and see where the router sends it: the expert, the words it marks for ×4 and the objects it places, and that expert’s video.",
    "slugs": [
     "beach-watercolor",
     "seine-oil",
     "table-chair",
     "donut-broccoli",
     "bedroom-tableau",
     "lamppost-still",
     "motorcycle-coast",
     "dog-running",
     "fountain",
     "indoor-pool"
    ]
   },
   "stations": [
    [
     "Prompt",
     "the user’s text"
    ],
    [
     "Router",
     "Qwen2.5-14B-Instruct answers 14 short questions, once, before generation: it picks the expert, marks style or color words for ×4 or gives two objects layout boxes"
    ],
    [
     "Expert",
     "weights plus attention changes; the same 1.3B model and 34 passes"
    ],
    [
     "Frame synthesis",
     "model-free; its motion input comes from the GPU’s optical-flow unit; runs as each block finishes"
    ],
    [
     "64 fps",
     "128 fps in the quality mode"
    ]
   ]
  },
  "frames": {
   "examples": [
    "dog-running",
    "clouds-drift"
   ],
   "left": 16,
   "right": 128,
   "rightOptions": [
    64,
    128
   ],
   "speed": 1,
   "mode": "side",
   "strip": {
    "factor": 8,
    "frames": 9
   },
   "eighth": [
    "clouds-drift"
   ],
   "quarter": [
    "clouds-drift"
   ],
   "stat": [
    [
     "+2.2",
     "VBench motion smoothness over our base model, all of it from frame synthesis"
    ],
    [
     "+1.15",
     "VBench Total from frame synthesis on top of the prompt-routed experts (86.89 → 88.04)"
    ]
   ],
   "loupe": {
    "title": "Flipbook",
    "gen": "Generated frames only",
    "ins": "With the 7 inserted frames",
    "note": "The same two generated frames: at 16 fps the picture jumps; with the inserted frames it moves."
   },
   "hint": "Slow it down: at ¼× every frame of the quality mode reaches the screen, and the generated frames turn into a slideshow while the quality mode still flows.",
   "modes": {
    "wipe": "Wipe",
    "side": "Side by side",
    "tri": "16 · 64 · 128"
   },
   "hold": "Hold to slow time",
   "trails": {
    "label": "Motion trails",
    "name": "motion trails",
    "title": "Each frame fades over the next few: the steps between generated frames show at 1×",
    "legend": "Motion trails: each frame fades over the next few, so the steps between generated frames show as separate copies; the inserted frames turn them into one streak."
   },
   "slowmo": {
    "label": "Auto slow motion",
    "pill": "Slow motion · ¼×",
    "title": "Each loop slows to ¼× at the moment that shows the difference"
   },
   "holdTitle": "¼× while you hold it",
   "holdTitleMoment": "While you hold it: ¼× at the moment, ½× elsewhere",
   "atMoment": "at the moment",
   "same16": "Both sides: the generated frames at 16 fps.",
   "metaSide": "Both sides: the same RouteVid video; the generated frames are unchanged.",
   "metaTri": "All three: the same RouteVid video; the generated frames are unchanged."
  },
  "results": {
   "figure": "progress",
   "optionalFigure": "ranking",
   "buildup": {
    "demo": [
     "beach-watercolor",
     "dog-running",
     "bedroom-tableau"
    ]
   },
   "notes": {
    "left": "Left: our base model at 16 fps, for reference.",
    "same16": "Right: the same video, our base model at 16 fps.",
    "ins128": "7 inserted frames per pair"
   }
  },
  "models": {
   "grid": {
    "order": [
     "rv",
     "self_forcing",
     "base",
     "longlive"
    ],
    "default": "bund-watercolor",
    "groups": [
     {
      "title": "Style",
      "slugs": [
       "bund-watercolor",
       "beach-watercolor",
       "corgi-black-white",
       "seine-oil",
       "astronaut-watercolor",
       "canyon-van-gogh"
      ]
     },
     {
      "title": "Layout",
      "slugs": [
       "table-chair",
       "donut-broccoli",
       "bottle-wine-glass",
       "spoon-bowl"
      ]
     },
     {
      "title": "Still frame",
      "slugs": [
       "lamppost-still"
      ]
     }
    ],
    "switch": [
     {
      "scene": "Corgi",
      "options": [
       [
        "black and white",
        "corgi-black-white"
       ],
       [
        "watercolor painting",
        "corgi-watercolor"
       ]
      ]
     },
     {
      "scene": "Canyon",
      "options": [
       [
        "watercolor painting",
        "canyon-watercolor"
       ],
       [
        "Van Gogh style",
        "canyon-van-gogh"
       ]
      ]
     },
     {
      "scene": "Seine",
      "options": [
       [
        "oil painting",
        "seine-oil"
       ],
       [
        "Van Gogh style",
        "seine-van-gogh"
       ]
      ]
     }
    ],
    "exposureDefault": [
     "lamppost-still"
    ]
   },
   "gallery": {
    "tabs": [
     "rv",
     "self_forcing",
     "base",
     "longlive"
    ],
    "shared": [
     "dog-running",
     "motorcycle-coast",
     "fountain",
     "glacier",
     "knife-spoon",
     "waterfall",
     "cherry-pond",
     "indoor-pool",
     "valley",
     "pizza-tie",
     "cliff",
     "parking-lot",
     "barn"
    ],
    "rvAndBaseOnly": [
     "drone-fantasy"
    ]
   },
   "switchHint": "Change the style word: the three released models miss it; RouteVid follows it.",
   "railHint": "Each thumbnail: the four models at the same moment, RouteVid top left.",
   "railMore": "Layout, still frame",
   "switchNote": "Each style word: all four from the same initial noise.",
   "totals": "VBench Total under our protocol, on the generated 16 fps frames: RouteVid 86.89 · Causal Forcing (our base model) 85.31. With frame synthesis, RouteVid reaches 88.04.",
   "game": {
    "cta": "Play: spot the one that follows the prompt",
    "stop": "Stop the game",
    "ask": "Read the prompt, then pick the video that follows it.",
    "right": "Found it: that is RouteVid.",
    "picked": "You picked {model}.",
    "miss": "RouteVid is the one ringed in blue.",
    "summary": "{n} of {m} found",
    "next": "Next prompt"
   }
  },
  "components": {
   "rows": [
    {
     "key": "no_span",
     "label": "Span amplification off (style weights and anchor kept)",
     "short": "Span amplification",
     "switch": [
      "Span amplification on",
      "off"
     ],
     "variants": [
      "no_span"
     ],
     "mode": "blink",
     "rate": 64,
     "examples": [
      "canyon-van-gogh",
      "beach-van-gogh"
     ],
     "definition": "The marked style words lose their ×4."
    },
    {
     "key": "routing_off",
     "label": "Routing off (no still weights, anchor or layout boxes)",
     "short": "Routing",
     "switch": [
      "Routing on",
      "off"
     ],
     "variants": [
      "routing_off",
      "motion_for_all"
     ],
     "mode": "blink",
     "rate": 16,
     "examples": [
      "knife-spoon",
      "snowboard-kite"
     ],
     "compareWith": {
      "routing_off": "Routing off",
      "motion_for_all": "Motion expert for all"
     },
     "byVariant": {
      "motion_for_all": {
       "label": "Motion expert for every prompt (base weights and the KV sink; layout boxes dropped)",
       "switch": [
        "Routing on",
        "Motion expert for all"
       ],
       "definition": "Every prompt runs the motion expert: base weights with the KV sink; layout boxes dropped."
      }
     },
     "definition": "Every prompt runs the base weights with KV frame selection only."
    },
    {
     "key": "no_finetuned",
     "label": "Base weights instead of the still weights",
     "short": "Still weights",
     "switch": [
      "Still weights",
      "Base weights"
     ],
     "variants": [
      "no_finetuned"
     ],
     "mode": "side",
     "rate": 16,
     "examples": [
      "courtyard-still"
     ],
     "definition": "The base weights replace the still weights; everything else is kept."
    }
   ],
   "routingNote": "Across VBench, routing off falls from 86.89 to 85.36, the level of our base model (generated frames).",
   "variantNote": {
    "routing_off": "Across VBench, routing off falls from 86.89 to 85.36, the level of our base model (generated frames).",
    "motion_for_all": "Across VBench, the motion expert for every prompt lowers the Total from 86.89 to 85.83 (generated frames)."
   }
  },
  "gallery": {
   "featured": [
    "cherry-pond",
    "clouds-drift",
    "drone-fantasy",
    "fox-watercolor",
    "lighthouse-van-gogh"
   ],
   "more": [
    "indoor-pool",
    "motorcycle-coast",
    "dog-running",
    "parking-lot",
    "lamppost-still",
    "willow-pond",
    "courtyard-still",
    "alley-tableau",
    "corgi-black-white",
    "corgi-watercolor",
    "corgi-hokusai",
    "seine-oil",
    "seine-watercolor",
    "astronaut-watercolor",
    "bund-watercolor",
    "beach-van-gogh",
    "tiger-pink",
    "strawberry-purple",
    "seine-van-gogh",
    "bottle-wine-glass",
    "donut-broccoli",
    "pizza-donut",
    "table-chair",
    "pizza-tie",
    "knife-spoon",
    "penguin-palm-tree",
    "cactus-snowman",
    "pineapple-watermelon",
    "snowboard-kite",
    "fountain",
    "glacier",
    "waterfall",
    "bench-tableau",
    "bedroom-tableau",
    "rocking-chair",
    "palace-tableau",
    "parthenon",
    "chaco-ruins",
    "reading-room",
    "orchid-garden",
    "bottle",
    "beach-watercolor",
    "canyon-van-gogh",
    "canyon-watercolor",
    "backpack-umbrella",
    "carrot-umbrella",
    "valley",
    "cliff",
    "barn",
    "fantasy-landscape",
    "tropical-beach",
    "corgi-nebula"
   ]
  },
  "cite": {
   "credits": [
    "Prompts: VBench and the extended prompts released with Self Forcing (both Apache-2.0), and our own for the examples tagged ‘our prompt’.",
    "Router: Qwen2.5-14B-Instruct.",
    "Baseline videos generated with the released Self Forcing, Causal Forcing and LongLive checkpoints.",
    "Inference optimizations adapted from UnStep (Mansour et al., 2026)."
   ]
  }
 },
 "figures": {
  "teaser": {
   "kicker": "",
   "caption": "Before generation, the LLM router of RouteVid picks an expert for each prompt (weights and attention changes) and can mark words to amplify (×4, for any expert) or give two named objects layout boxes (dashed outlines; never for the motion expert). Top: our base model (the released Causal Forcing model); bottom: RouteVid in its default mode (frame synthesis from 16 to 64 fps), both from the same initial noise; frames at 5 s, insets at 0 s.",
   "alt": "Overview figure: four prompts, each with the base model above RouteVid and the expert the router picks.",
   "optional": false
  },
  "progress": {
   "kicker": "",
   "caption": "VBench Total of few-step causal video models by release date, as reported in each paper. RouteVid reaches 88.04, 1.8 above the bidirectional Wan2.1 14B with 50 denoising steps (dashed).",
   "alt": "VBench Total of few-step causal video models by release date; RouteVid reaches 88.04.",
   "optional": false
  },
  "method": {
   "kicker": "",
   "caption": "Overview of RouteVid. Before generation, the router selects one of four experts, each a set of weights with its own attention changes, and adapts it to the prompt by marking words to amplify or giving two named objects layout boxes (never for the motion expert); our model-free frame synthesis interpolates each finished block (×4 in the default mode, from 16 to 64 fps) while the next one is generated.",
   "alt": "Method overview: the router selects one of four experts, and frame synthesis interpolates each finished block.",
   "optional": false
  },
  "ranking": {
   "kicker": "",
   "caption": "The models of the timeline ranked by VBench Total as reported in each paper (dashed: Wan2.1 14B with 50 denoising steps). All are 1.3B models built on Wan2.1-T2V-1.3B except SCD (1.6B), SANA-Video (2B) and LongLive-2.0 (5B).",
   "alt": "The models of the timeline ranked by VBench Total.",
   "optional": true
  }
 },
 "numbers": {
  "headline": [
   [
    88.04,
    "VBench Total, default mode"
   ],
   [
    88.13,
    "quality mode"
   ],
   [
    85.31,
    "our base model"
   ]
  ],
  "buildup": {
   "base": 85.31,
   "experts": 86.89,
   "both": 88.04,
   "quality": 88.13,
   "fsGain": [
    1.15
   ],
   "expertGain": [
    1.58
   ]
  },
  "cost": {
   "gpuSeconds4x": 0.06,
   "gpuSeconds8x": 0.08,
   "passes": 34,
   "passesAll": 134,
   "factor": 5.2,
   "clip": 5,
   "stream": 3.74,
   "stream8x": 3.76,
   "all": 19.37
  },
  "gaps": {
   "base": 2.73,
   "hindsight": 2.3,
   "wan14b": 1.82
  },
  "dims": {
   "color": 8.4,
   "multipleObjects": 7.0,
   "spatial": 6.4,
   "dynamic": 5.6
  },
  "oneProtocol": {
   "rv16": 86.89,
   "base": 85.31
  },
  "remove": {
   "experts": 86.89,
   "routingOff": 85.36,
   "motionForAll": 85.83
  },
  "frames": {
   "motionSmoothness": 2.2
  },
  "qualitySemantic": [
   88.67,
   85.52
  ]
 },
 "external": {
  "unstepPaper": "https://arxiv.org/abs/2609.32518"
 }
};

import type { VoiceScenario } from "@prisma/client";

import { AudioPlayer } from "@/components/audio-player";
import type { ProductDetail } from "@/lib/server/products";

export type ProductDetailCopy = {
  tastingNotesTitle: string;
  tastingNotesFallback: string;
  foodPairingsTitle: string;
  foodPairingsFallback: string;
  servingTemperatureTitle: string;
  audioSectionTitle: string;
  audioUnavailable: string;
  transcriptLabel: string;
  playLabel: string;
  pauseLabel: string;
  errorLabel: string;
  scenarioLabels: Partial<Record<VoiceScenario, string>>;
};

type ProductDetailProps = {
  product: ProductDetail;
  copy: ProductDetailCopy;
};

export function ProductDetailSection({ product, copy }: ProductDetailProps) {
  return (
    <article className="product-detail">
      <header className="product-detail__header">
        <h1>{product.name}</h1>
        <p className="product-detail__summary">{product.shortDescription}</p>
      </header>

      <div className="product-detail__grid">
        <section>
          <h2>{copy.tastingNotesTitle}</h2>
          {renderList(product.tastingNotes, copy.tastingNotesFallback)}
        </section>

        <section>
          <h2>{copy.foodPairingsTitle}</h2>
          {renderList(product.foodPairings, copy.foodPairingsFallback)}
        </section>

        {product.suggestedServingTemp && (
          <section className="product-detail__serving">
            <h2>{copy.servingTemperatureTitle}</h2>
            <p>{product.suggestedServingTemp}</p>
          </section>
        )}
      </div>

      <section>
        <h2>{copy.audioSectionTitle}</h2>
        {product.voiceFiles.length === 0 && (
          <p>{copy.audioUnavailable}</p>
        )}
        <div className="product-detail__audio">
          {product.voiceFiles.map((voiceFile) => (
            <AudioPlayer
              key={`${voiceFile.scenario}-${voiceFile.languageCode}-${voiceFile.storageKey}`}
              src={voiceFile.storageKey}
              title={copy.scenarioLabels[voiceFile.scenario] ?? voiceFile.scenario}
              transcript={voiceFile.transcript}
              transcriptLabel={copy.transcriptLabel}
              errorLabel={copy.errorLabel}
              playLabel={copy.playLabel}
              pauseLabel={copy.pauseLabel}
            />
          ))}
        </div>
      </section>
    </article>
  );
}

function renderList(items: string[], fallback: string) {
  if (!items.length) {
    return <p>{fallback}</p>;
  }

  return (
    <ul>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { CITO_DURATION } from './citoConfig';

const CitoBenefitsBar: React.FC = () => (
<section className="cito-marquee" aria-label="Inbegrepen bij de training">
        <div className="cito-marquee-window">
          <div id="cito-benefits-track" className="cito-marquee-track">
            {[0, 1].map((copy) => (
              <ul key={copy} className="cito-marquee-group" aria-hidden={copy === 1 ? true : undefined}>
                {['Nu afgeprijsd met 25% korting', 'Maximaal 6 kinderen', 'Persoonlijke uitleg', 'Ruimte voor vragen', `${CITO_DURATION} samen oefenen`, 'Twee boekjes mee naar huis', 'Handige ezelsbruggetjes', 'Inclusief hapje en drankje'].map((benefit) => (
                  <li key={benefit}><CheckCircle2 size={16} aria-hidden="true" />{benefit}</li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </section>
);

export default CitoBenefitsBar;

import './CitoPage.css';
import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { CITO_PRICE, CITO_TRAINING_SLOTS } from './citoConfig';
import CitoShell from './CitoShell';
import CitoBenefitsBar from './CitoBenefitsBar';
import { EMPTY_FORM, FIELDS, INFO_PAGE, PAY_PAGE, loadFormDraft, saveFormDraft, clearFormDraft, fieldInputClass, makeReference, loadState, saveState, validateForm, type CitoErrors, type CitoFormState } from './citoStore';

/* --------------------------------------------------------------- the page */

const CitoPage: React.FC = () => {
  const [form, setForm] = useState<CitoFormState>(() => {
    const availableSlots = CITO_TRAINING_SLOTS.filter((slot) => !slot.full);
    const savedForm = loadFormDraft() ?? loadState()?.form ?? EMPTY_FORM;
    const requestedSlot = new URLSearchParams(window.location.search).get('moment');
    const slotId = availableSlots.some((slot) => slot.id === requestedSlot)
      ? requestedSlot!
      : availableSlots.some((slot) => slot.id === savedForm.slotId)
        ? savedForm.slotId
        : (availableSlots.length === 1 ? availableSlots[0].id : '');
    return { ...savedForm, slotId };
  });
  const [errors, setErrors] = useState<CitoErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const nextSlot = CITO_TRAINING_SLOTS.find((slot) => slot.id === form.slotId && !slot.full)
    ?? CITO_TRAINING_SLOTS.find((slot) => !slot.full);
  const errorList = useMemo(() => Object.entries(errors).map(([k, v]) => ({ field: k as keyof CitoFormState, message: v as string })), [errors]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (submitted) {
      const next = { ...form, [name]: value };
      const found = validateForm(next);
      setErrors(found);
      if (Object.keys(found).length === 0) setShowValidation(false);
    }
  };

  /* Aanmelding opslaan en direct door naar de aparte betaalpagina. Versturen
     naar ons gebeurt daar pas nadat de bezoeker meldt dat hij heeft betaald. */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const found = validateForm(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setShowValidation(true);
      const first = Object.keys(found)[0];
      const el = document.querySelector<HTMLElement>(`[name="${first}"]`);
      if (el) {
        el.focus({ preventScroll: true });
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    const reference = makeReference();
    const postalCode = form.postalCode.replace(/\s/g, '').toUpperCase();
    const normalizedForm = {
      ...form,
      street: form.street.trim(),
      houseNumber: form.houseNumber.trim(),
      postalCode: `${postalCode.slice(0, 4)} ${postalCode.slice(4)}`,
      city: form.city.trim(),
    };
    saveState({ reference, form: normalizedForm, paymentReported: false, sendState: 'idle' });
    clearFormDraft();
    window.location.href = PAY_PAGE;
  };

  return (
    <CitoShell
      activeStep={0}
      showSteps={false}
      minimal
      headerRight={
        <a
          href={INFO_PAGE}
          onClick={() => saveFormDraft(form)}
          className="inline-flex items-center gap-2 bg-primary text-white font-bold px-5 py-2.5 rounded-full shadow-sm hover:bg-primaryHover transition-colors"
        >
          Meer info <ArrowRight size={18} />
        </a>
      }
    >
      <div className="classlou-cito">
      <CitoBenefitsBar />
      {/* ------------------------------------------------ inschrijven */}
      <section id="inschrijven" className="cito-section cito-registration-first pb-12 sm:pb-16 scroll-mt-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="cito-booking rounded-3xl border p-6 sm:p-10">
            <div className="mb-6">
              <p className="cito-eyebrow text-xs font-bold uppercase tracking-wider">Cito-training · groep 5 t/m 8</p>
              <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-gray-900">Meld uw kind aan</h1>
              <div className="cito-registration-summary mt-4 rounded-xl p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-bold text-gray-900">{nextSlot?.day ?? 'Nieuwe data volgen'}</p>
                    <p className="mt-1 text-sm text-gray-600">{nextSlot?.location ?? 'Neem contact op voor de mogelijkheden'}</p>
                  </div>
                  <strong className="shrink-0 text-xl text-primary">{CITO_PRICE}</strong>
                </div>
                <p className="mt-2 text-xs text-gray-600">Maximaal 6 kinderen · 2 boekjes voor thuis inbegrepen</p>
                <p className="mt-1 text-xs text-gray-600">Totaalprijs in EUR.</p>
              </div>
              <p className="mt-4 text-sm text-gray-600">Vul uw gegevens in. Daarna controleert u uw aanmelding en betaalt u veilig via Mollie.</p>
            </div>

            {showValidation && errorList.length > 0 && (
              <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-5">
                <p className="flex items-center gap-2 font-bold text-red-800">
                  <AlertCircle size={20} /> Nog even deze gegevens aanpassen
                </p>
                <ul className="mt-2 space-y-1 text-red-700 text-sm list-disc list-inside">
                  {errorList.map((err) => (
                    <li key={err.field}>{err.message}</li>
                  ))}
                </ul>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {([
                { id: 'contact', title: 'Uw gegevens' },
                { id: 'address', title: 'Uw adres' },
                { id: 'child', title: 'Uw kind' },
              ] as const).map((group) => (
                <fieldset key={group.id}>
                  <legend className="mb-4 text-base font-bold text-gray-900">{group.title}</legend>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {FIELDS.filter((field) => field.group === group.id).map((field) => (
                      <div key={field.name}>
                        <label htmlFor={field.name} className="block text-sm font-semibold text-gray-700 mb-2">
                          {field.label} {field.required ? '*' : ''}
                        </label>
                        {field.type === 'select' ? (
                          <select
                            id={field.name}
                            name={field.name}
                            value={form[field.name]}
                            onChange={handleChange}
                            required={field.required}
                            aria-invalid={!!errors[field.name]}
                            aria-describedby={errors[field.name] ? `${field.name}-error` : undefined}
                            className={fieldInputClass(!!errors[field.name])}
                          >
                            <option value="">Kies een optie</option>
                            {(field.options || []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            id={field.name}
                            name={field.name}
                            type={field.type}
                            inputMode={field.type === 'tel' ? 'tel' : undefined}
                            autoComplete={field.autoComplete ?? 'off'}
                            value={form[field.name]}
                            onChange={handleChange}
                            placeholder={field.placeholder}
                            autoCapitalize={field.name === 'postalCode' ? 'characters' : undefined}
                            required={field.required}
                            aria-invalid={!!errors[field.name]}
                            aria-describedby={errors[field.name] ? `${field.name}-error` : undefined}
                            className={fieldInputClass(!!errors[field.name])}
                          />
                        )}
                        {errors[field.name] && (
                          <p id={`${field.name}-error`} className="mt-2 flex items-start gap-2 text-sm text-red-600">
                            <AlertCircle size={16} className="mt-0.5 shrink-0" /> {errors[field.name]}
                          </p>
                        )}
                      </div>
                    ))}

                  </div>
                </fieldset>
              ))}

              <div>
                <label htmlFor="slotId" className="block text-sm font-semibold text-gray-700 mb-2">
                  Gewenst trainingsmoment *
                </label>
                <select
                  id="slotId"
                  name="slotId"
                  value={form.slotId}
                  onChange={handleChange}
                  required
                  aria-invalid={!!errors.slotId}
                  aria-describedby={errors.slotId ? 'slotId-error' : undefined}
                  className={fieldInputClass(!!errors.slotId)}
                >
                  <option value="">Kies een moment</option>
                  {CITO_TRAINING_SLOTS.map((s) => (
                    <option key={s.id} value={s.id} disabled={s.full}>
                      {s.day}{s.full ? ' — Vol' : ''} · {s.time} · {s.location}
                    </option>
                  ))}
                </select>
                {errors.slotId && (
                  <p id="slotId-error" className="mt-2 flex items-start gap-2 text-sm text-red-600">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" /> {errors.slotId}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="comments" className="block text-sm font-semibold text-gray-700 mb-2">
                  Eventuele opmerkingen <span className="font-normal text-gray-500">(optioneel)</span>
                </label>
                <textarea
                  id="comments"
                  name="comments"
                  rows={3}
                  value={form.comments}
                  onChange={handleChange}
                  placeholder="Bijv. waar uw kind moeite mee heeft, of een vraag over de training"
                  className={fieldInputClass(false)}
                />
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 px-8 py-4 text-lg font-bold rounded-xl text-white bg-primary hover:bg-primaryHover shadow-lg"
              >
                Verder naar betalen <ArrowRight size={20} />
              </button>

              <p className="text-center text-sm text-gray-500">
                Veilig betalen met iDEAL, creditcard of Bancontact via Mollie. Uw aanmelding wordt automatisch doorgestuurd zodra Mollie uw betaling bevestigt.
              </p>
              <p className="text-center text-xs text-gray-500">
                Bekijk vooraf de <a href="/voorwaarden.html" onClick={() => saveFormDraft(form)} className="underline underline-offset-2">algemene voorwaarden</a>, inclusief <a href="/voorwaarden.html#annuleren" onClick={() => saveFormDraft(form)} className="underline underline-offset-2">annuleren en bedenktijd</a>.{' '}
                Lees hoe we met uw gegevens omgaan in onze{' '}
                <a href="/privacy.html" onClick={() => saveFormDraft(form)} className="underline underline-offset-2">privacyverklaring</a>.
              </p>
            </form>
          </div>
        </div>
      </section>

      </div>
    </CitoShell>
  );
};

export default CitoPage;

export function TotalBlack() {
  return (
    <section className="total-black" id="dress-code" aria-labelledby="dress-title">
      <p className="section-eyebrow">
        DRESS CODE DELLA SERATA <span>✦</span> NERO ASSOLUTO
      </p>
      <h2 className="tb-title" id="dress-title">TOTAL BLACK</h2>
      <div className="tb-card">
        <div className="tb-visual" aria-hidden="true">
          <span className="tb-orbit" />
          <span className="tb-orbit tb-orbit-two" />
          <span className="tb-core" />
          <span className="tb-spark tb-spark-one">✦</span>
          <span className="tb-spark tb-spark-two">✧</span>
          <span className="tb-spark tb-spark-three">✦</span>
        </div>

        <div className="tb-copy">
          <p className="tb-lead">
            Il dress code della serata è uno solo: nero assoluto, dalla testa ai piedi.
          </p>
          <p>Tutti gli invitati dovranno vestirsi completamente di nero.</p>
          <p>
            Non esiste un obbligo di abbigliamento elegante: ognuno è libero di scegliere il proprio stile, purché
            sia nero.
          </p>
        </div>
      </div>
    </section>
  );
}

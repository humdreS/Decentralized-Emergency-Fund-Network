(define-constant ERR-NOT-VERIFIED u100)
(define-constant ERR-INSUFFICIENT-FUNDS u101)
(define-constant ERR-INVALID-BENEFICIARY u102)
(define-constant ERR-INVALID-SEVERITY u103)
(define-constant ERR-INVALID-ALERT-ID u104)
(define-constant ERR-INVALID-AMOUNT u105)
(define-constant ERR-INVALID-REGION u106)
(define-constant ERR-INVALID-THRESHOLD u107)
(define-constant ERR-RELEASE-ALREADY-EXECUTED u108)
(define-constant ERR-NOT-AUTHORIZED u109)
(define-constant ERR-INVALID-TIMESTAMP u110)
(define-constant ERR-INVALID-SCALE-FACTOR u111)
(define-constant ERR-INVALID-MAX-RELEASE u112)
(define-constant ERR-INVALID-MIN-RELEASE u113)
(define-constant ERR-INVALID-BENEFICIARY-COUNT u114)
(define-constant ERR-INVALID-DISASTER-TYPE u115)
(define-constant ERR-INVALID-VERIFICATION-COUNT u116)
(define-constant ERR-INVALID-POOL-BALANCE u117)
(define-constant ERR-INVALID-RELEASE-PERCENT u118)
(define-constant ERR-INVALID-GRACE-PERIOD u119)
(define-constant ERR-INVALID-LOCATION u120)
(define-constant ERR-INVALID-CURRENCY u121)
(define-constant ERR-INVALID-STATUS u122)
(define-constant ERR-MAX-RELEASES-EXCEEDED u123)
(define-constant ERR-INVALID-UPDATE-PARAM u124)
(define-constant ERR-AUTHORITY-NOT-VERIFIED u125)

(define-constant MIN-SEVERITY-THRESHOLD u5)
(define-constant DEFAULT_SCALE_FACTOR u100)
(define-constant MAX_RELEASE_PERCENT u100)
(define-constant MIN_RELEASE_PERCENT u1)
(define-constant MAX_BENEFICIARIES u50)

(define-data-var next-release-id uint u0)
(define-data-var max-releases uint u1000)
(define-data-var release-fee uint u100)
(define-data-var authority-contract (optional principal) none)
(define-data-var oracle-verification-contract principal 'SP000000000000000000002Q6VF78.bogus-oracle)
(define-data-var fund-pool-contract principal 'SP000000000000000000002Q6VF78.bogus-pool)
(define-data-var beneficiary-registry-contract principal 'SP000000000000000000002Q6VF78.bogus-registry)

(define-map releases
  uint
  {
    alert-id: uint,
    severity: uint,
    region: (string-utf8 100),
    amount-released: uint,
    timestamp: uint,
    executor: principal,
    disaster-type: (string-utf8 50),
    verification-count: uint,
    status: bool,
    beneficiary-count: uint
  }
)

(define-map release-updates
  uint
  {
    update-severity: uint,
    update-amount: uint,
    update-timestamp: uint,
    updater: principal
  }
)

(define-map releases-by-alert
  uint
  uint)

(define-read-only (get-release (id uint))
  (map-get? releases id)
)

(define-read-only (get-release-updates (id uint))
  (map-get? release-updates id)
)

(define-read-only (is-release-executed (alert-id uint))
  (is-some (map-get? releases-by-alert alert-id))
)

(define-private (validate-severity (severity uint))
  (if (and (>= severity MIN-SEVERITY-THRESHOLD) (<= severity u10))
      (ok true)
      (err ERR-INVALID-SEVERITY))
)

(define-private (validate-alert-id (alert-id uint))
  (if (> alert-id u0)
      (ok true)
      (err ERR-INVALID-ALERT-ID))
)

(define-private (validate-amount (amount uint))
  (if (> amount u0)
      (ok true)
      (err ERR-INVALID-AMOUNT))
)

(define-private (validate-region (region (string-utf8 100)))
  (if (and (> (len region) u0) (<= (len region) u100))
      (ok true)
      (err ERR-INVALID-REGION))
)

(define-private (validate-threshold (threshold uint))
  (if (and (> threshold u0) (<= threshold u100))
      (ok true)
      (err ERR-INVALID-THRESHOLD))
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
      (ok true)
      (err ERR-INVALID-TIMESTAMP))
)

(define-private (validate-scale-factor (factor uint))
  (if (and (> factor u0) (<= factor u1000))
      (ok true)
      (err ERR-INVALID-SCALE-FACTOR))
)

(define-private (validate-max-release (max uint))
  (if (> max u0)
      (ok true)
      (err ERR-INVALID-MAX-RELEASE))
)

(define-private (validate-min-release (min uint))
  (if (> min u0)
      (ok true)
      (err ERR-INVALID-MIN-RELEASE))
)

(define-private (validate-beneficiary-count (count uint))
  (if (and (> count u0) (<= count MAX_BENEFICIARIES))
      (ok true)
      (err ERR-INVALID-BENEFICIARY-COUNT))
)

(define-private (validate-disaster-type (type (string-utf8 50)))
  (if (or (is-eq type "earthquake") (is-eq type "flood") (is-eq type "wildfire") (is-eq type "hurricane"))
      (ok true)
      (err ERR-INVALID-DISASTER-TYPE))
)

(define-private (validate-verification-count (count uint))
  (if (> count u0)
      (ok true)
      (err ERR-INVALID-VERIFICATION-COUNT))
)

(define-private (validate-pool-balance (balance uint))
  (if (> balance u0)
      (ok true)
      (err ERR-INVALID-POOL-BALANCE))
)

(define-private (validate-release-percent (percent uint))
  (if (and (>= percent MIN_RELEASE_PERCENT) (<= percent MAX_RELEASE_PERCENT))
      (ok true)
      (err ERR-INVALID-RELEASE-PERCENT))
)

(define-private (validate-grace-period (period uint))
  (if (<= period u30)
      (ok true)
      (err ERR-INVALID-GRACE-PERIOD))
)

(define-private (validate-location (loc (string-utf8 100)))
  (if (and (> (len loc) u0) (<= (len loc) u100))
      (ok true)
      (err ERR-INVALID-LOCATION))
)

(define-private (validate-currency (cur (string-utf8 20)))
  (if (or (is-eq cur "STX") (is-eq cur "USD") (is-eq cur "BTC"))
      (ok true)
      (err ERR-INVALID-CURRENCY))
)

(define-private (validate-status (status bool))
  (ok true)
)

(define-private (validate-principal (p principal))
  (if (not (is-eq p 'SP000000000000000000002Q6VF78))
      (ok true)
      (err ERR-NOT-AUTHORIZED))
)

(define-public (set-authority-contract (contract-principal principal))
  (begin
    (try! (validate-principal contract-principal))
    (asserts! (is-none (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set authority-contract (some contract-principal))
    (ok true)
  )
)

(define-public (set-max-releases (new-max uint))
  (begin
    (asserts! (> new-max u0) (err ERR-INVALID-MAX-RELEASE))
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set max-releases new-max)
    (ok true)
  )
)

(define-public (set-release-fee (new-fee uint))
  (begin
    (asserts! (>= new-fee u0) (err ERR-INVALID-UPDATE-PARAM))
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set release-fee new-fee)
    (ok true)
  )
)

(define-public (set-oracle-verification-contract (contract principal))
  (begin
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (asserts! (is-eq tx-sender (unwrap! (var-get authority-contract) (err ERR-NOT-AUTHORIZED))) (err ERR-NOT-AUTHORIZED))
    (var-set oracle-verification-contract contract)
    (ok true)
  )
)

(define-public (set-fund-pool-contract (contract principal))
  (begin
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (asserts! (is-eq tx-sender (unwrap! (var-get authority-contract) (err ERR-NOT-AUTHORIZED))) (err ERR-NOT-AUTHORIZED))
    (var-set fund-pool-contract contract)
    (ok true)
  )
)

(define-public (set-beneficiary-registry-contract (contract principal))
  (begin
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (asserts! (is-eq tx-sender (unwrap! (var-get authority-contract) (err ERR-NOT-AUTHORIZED))) (err ERR-NOT-AUTHORIZED))
    (var-set beneficiary-registry-contract contract)
    (ok true)
  )
)

(define-private (get-verified-alert (alert-id uint))
  (contract-call? .oracle-verification get-alert-details alert-id)
)

(define-private (get-pool-balance)
  (contract-call? .fund-pool get-balance)
)

(define-private (withdraw-from-pool (amount uint) (recipient principal))
  (contract-call? .fund-pool withdraw amount recipient)
)

(define-private (get-beneficiaries-for-region (region (string-utf8 100)))
  (contract-call? .beneficiary-registry get-beneficiaries region)
)

(define-private (calculate-release-amount (severity uint) (pool-balance uint) (scale-factor uint))
  (/ (* pool-balance severity scale-factor) u1000)
)

(define-public (execute-release (alert-id uint) (scale-factor uint))
  (let (
        (next-id (var-get next-release-id))
        (current-max (var-get max-releases))
        (authority (var-get authority-contract))
        (verified-alert (unwrap! (get-verified-alert alert-id) (err ERR-NOT-VERIFIED)))
        (severity (get severity verified-alert))
        (region (get region verified-alert))
        (disaster-type (get disaster-type verified-alert))
        (verification-count (get verification-count verified-alert))
        (pool-balance (unwrap! (get-pool-balance) (err ERR-INSUFFICIENT-FUNDS)))
        (beneficiaries (unwrap! (get-beneficiaries-for-region region) (err ERR-INVALID-BENEFICIARY)))
        (beneficiary-count (len beneficiaries))
        (release-amount (calculate-release-amount severity pool-balance scale-factor))
      )
    (asserts! (< next-id current-max) (err ERR-MAX-RELEASES-EXCEEDED))
    (try! (validate-alert-id alert-id))
    (try! (validate-severity severity))
    (try! (validate-region region))
    (try! (validate-scale-factor scale-factor))
    (try! (validate-disaster-type disaster-type))
    (try! (validate-verification-count verification-count))
    (try! (validate-pool-balance pool-balance))
    (try! (validate-beneficiary-count beneficiary-count))
    (asserts! (not (is-release-executed alert-id)) (err ERR-RELEASE-ALREADY-EXECUTED))
    (let ((authority-recipient (unwrap! authority (err ERR-AUTHORITY-NOT-VERIFIED))))
      (try! (stx-transfer? (var-get release-fee) tx-sender authority-recipient))
    )
    (fold (lambda (ben principal acc)
            (try! (withdraw-from-pool (/ release-amount beneficiary-count) ben))
            (ok true)
          ) beneficiaries (ok true))
    (map-set releases next-id
      {
        alert-id: alert-id,
        severity: severity,
        region: region,
        amount-released: release-amount,
        timestamp: block-height,
        executor: tx-sender,
        disaster-type: disaster-type,
        verification-count: verification-count,
        status: true,
        beneficiary-count: beneficiary-count
      }
    )
    (map-set releases-by-alert alert-id next-id)
    (var-set next-release-id (+ next-id u1))
    (print { event: "release-executed", id: next-id })
    (ok next-id)
  )
)

(define-public (update-release
  (release-id uint)
  (update-severity uint)
  (update-amount uint)
)
  (let ((release (map-get? releases release-id)))
    (match release
      r
        (begin
          (asserts! (is-eq (get executor r) tx-sender) (err ERR-NOT-AUTHORIZED))
          (try! (validate-severity update-severity))
          (try! (validate-amount update-amount))
          (map-set releases release-id
            (merge r {
              severity: update-severity,
              amount-released: update-amount,
              timestamp: block-height
            })
          )
          (map-set release-updates release-id
            {
              update-severity: update-severity,
              update-amount: update-amount,
              update-timestamp: block-height,
              updater: tx-sender
            }
          )
          (print { event: "release-updated", id: release-id })
          (ok true)
        )
      (err ERR-INVALID-ALERT-ID)
    )
  )
)

(define-public (get-release-count)
  (ok (var-get next-release-id))
)

(define-public (check-release-existence (alert-id uint))
  (ok (is-release-executed alert-id))
)
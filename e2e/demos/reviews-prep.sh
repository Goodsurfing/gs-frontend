#!/usr/bin/env bash
# Данные для демо «Новые отзывы» (reviews.demo.ts) на стейдже:
# - вакансия «Эко-ферма у Онежского озера» у host@test.com (ночной restore её удаляет);
# - одноразовые волонтёры (/api/test/create-user): Анна — одна поездка летом 2025 без отзыва,
#   Борис — три поездки (2023, 2024, 2025) с отзывами о каждой.
# Даты поездок в прошлом API не принимает как «прошедшие» — их сдвигаем в базе стейджа (psql по SSH).
# Нужны: E2E_TOKEN, E2E_USERS_PASSWORD, ключ ~/.ssh/gs_prod_ed25519, папка с фото (PHOTOS_DIR, *.jpg).
# Результат — e2e/demos/output/reviews/data.json.
set -euo pipefail
API="${E2E_API_URL:-https://api-staging.goodsurfing.org}"
PHOTOS_DIR="${PHOTOS_DIR:?папка с фото для обложки и отзывов}"
OUT="$(cd "$(dirname "$0")" && pwd)/output/reviews"
mkdir -p "$OUT"

psql_stg() {
    ssh -o ConnectTimeout=15 -i ~/.ssh/gs_prod_ed25519 ubuntu@111.88.243.212 \
        "docker exec -i gs-postgres-1 psql -U gs_app -d goodsurfing -At -v ON_ERROR_STOP=1" <<< "$1"
}
token() { curl -sf "$API/api/v1/token" -H 'Content-Type: application/json' -d "{\"email\":\"$1\",\"password\":\"$2\"}" | jq -r .accessToken; }
call() { # метод путь токен [json] [content-type]
    curl -sf -X "$1" "$API$2" -H "Authorization: Bearer $3" -H "Content-Type: ${5:-application/json}" ${4:+-d "$4"}
}
upload() { curl -sf "$API/api/v1/media_objects" -H "Authorization: Bearer $1" -H 'Accept: application/ld+json' -F "file=@$2" | jq -r .id; }

HOST=$(token host@test.com "$E2E_USERS_PASSWORD")
ORG=$(call GET /api/v1/personal/organization "$HOST" | jq -r .id)

# Вакансия (VID=<id> — дозаполнить уже созданную)
VID=${VID:-}
[ -n "$VID" ] || VID=$(call POST /api/v1/vacancies "$HOST" '{
  "where": {"address": "Республика Карелия, Медвежьегорский район, деревня Толвуя", "latitude": 62.7, "longitude": 35.0},
  "when": {"isFullYearAcceptable": true, "durationMinDays": 14, "durationMaxDays": 60, "isApplicableAtTheEnd": true, "periods": []},
  "howNeeds": {"gender": ["female","male"], "ageMin": 18, "ageMax": 60, "volunteerPlaceCount": 6, "receptionPlace": "any", "additionalInfo": "", "needAllLanguages": false, "requiredLanguages": []}
}' | jq -r .id)
COVER=$(upload "$HOST" "$PHOTOS_DIR/p1.jpg")
call PATCH "/api/v1/vacancy/description/$VID" "$HOST" "$(jq -n --arg img "$COVER" '{
  title: "Эко-ферма у Онежского озера", categoryIds: [3, 4],
  shortDescription: "Помощь на семейной ферме в Карелии: козы, огород, баня по субботам и озеро в двух шагах.",
  description: "Небольшая семейная ферма на берегу Онежского озера. Держим коз и кур, растим овощи, принимаем гостей летом. Волонтёры помогают по хозяйству, на огороде и на кухне.\n\nЖивём в деревенском доме, по субботам баня, по вечерам — костёр и озеро.",
  imageId: $img}')" >/dev/null
call PATCH "/api/v1/vacancy/condition/$VID" "$HOST" '{"houseIds":[2],"foodIds":[1],"transferIds":[],"conveniences":["electricity","bath"],"additionalFeatures":[],"volunteerContributions":0,"volunteerRemuneration":0,"currency":"RUB","additionalConditions":""}' >/dev/null
call PATCH "/api/v1/vacancy/what-to-do/$VID" "$HOST" '{"skillIds":[2,10,11],"additionalSkills":[],"hours":5,"timeType":"day","dayOff":2,"externalInfo":""}' >/dev/null
call PATCH "/api/v1/vacancy/$VID/toggle-status" "$HOST" '{"status":"active"}' >/dev/null

new_volunteer() { # префикс имя фамилия → токен
    local email="e2e-demo-$1-$(date +%s)@test.local" password='E2eSession2026x'
    curl -sf "$API/api/test/create-user" -H "X-E2E-Token: $E2E_TOKEN" -H 'Content-Type: application/json' \
        -d "{\"email\":\"$email\",\"password\":\"$password\",\"admin\":false}" >/dev/null
    local t; t=$(token "$email" "$password")
    call POST /api/v1/personal/volunteer "$t" '{}' >/dev/null
    call PATCH /api/v1/profile "$t" "{\"firstName\":\"$2\",\"lastName\":\"$3\",\"locale\":\"ru\"}" >/dev/null
    echo "$email $t"
}

# Поездка: отклик → организатор принимает → даты в прошлом (заявка подана до поездки)
trip() { # токен волонтёра created start end → id заявки
    local app
    app=$(call POST /api/v1/applications "$1" "{\"vacancy\":\"/api/v1/vacancies/$VID\",\"startDate\":\"$(date -v+20d +%Y-%m-%d)T00:00:00+03:00\",\"endDate\":\"$(date -v+40d +%Y-%m-%d)T00:00:00+03:00\"}" | jq -r .id)
    call PATCH "/api/v1/application_forms/$app/status" "$HOST" '{"status":"accepted"}' application/merge-patch+json >/dev/null
    psql_stg "update application set created='$2', start_date='$3', end_date='$4' where id=$app;" >/dev/null
    echo "$app"
}

read -r ANNA_EMAIL ANNA <<< "$(new_volunteer anna Анна Смирнова)"
ANNA_APP=$(trip "$ANNA" 2025-05-10 2025-07-01 2025-07-21)

# Вера — две поездки без отзыва: в кабинете две строки с датами
read -r VERA_EMAIL VERA <<< "$(new_volunteer vera Вера Козлова)"
trip "$VERA" 2024-03-01 2024-06-10 2024-06-30 >/dev/null
trip "$VERA" 2025-03-01 2025-09-01 2025-09-20 >/dev/null

# ONLY_NEW_VOLUNTEERS=1 — Бориса и его отзывы не заводить (уже есть у вакансии)
BORIS_EMAIL="${BORIS_EMAIL:-}"
if [ -z "${ONLY_NEW_VOLUNTEERS:-}" ]; then
read -r BORIS_EMAIL BORIS <<< "$(new_volunteer boris Борис Петров)"
review() { # токен заявка оценка дата what_did living memorable advice
    local id
    id=$(call POST /api/v1/review-vacancy "$1" "$(jq -n --argjson v "$VID" --argjson a "$2" --argjson r "$3" \
        --arg w "$5" --arg l "$6" --arg m "$7" --arg ad "$8" \
        '{vacancyId:$v, applicationId:$a, rating:$r, description:"", imageIds:[], answers:({what_did:$w, living:$l, memorable:$m, advice:$ad} | with_entries(select(.value != "")))}')" | jq -r .id)
    psql_stg "update review_vacancy set created='$4' where id='$id';" >/dev/null
}
B1=$(trip "$BORIS" 2023-05-01 2023-06-05 2023-06-25)
review "$BORIS" "$B1" 4 '2023-06-28 12:00' 'Чинили забор и строили новый курятник, по утрам пасли коз.' 'Жили в доме с хозяевами, готовили по очереди. Работали до обеда, вечером свободны.' '' 'Возьмите резиновые сапоги — после дождя без них никуда.'
B2=$(trip "$BORIS" 2024-04-15 2024-07-01 2024-07-20)
review "$BORIS" "$B2" 5 '2024-07-23 12:00' 'Второй раз — уже как свой: помогал с сенокосом и учил новичков доить коз.' '' 'Ночная рыбалка с хозяином и туман над озером в пять утра.' ''
B3=$(trip "$BORIS" 2025-04-20 2025-08-02 2025-08-24)
review "$BORIS" "$B3" 5 '2025-08-26 12:00' 'В этот раз — огород и теплица: собрали рекордный урожай огурцов.' 'Всё так же уютно: баня по субботам, общий ужин, хозяева как родные.' 'Как козлята узнавали меня через год.' 'Если понравится — приезжайте ещё, здесь рады тем, кто возвращается.'
fi

jq -n --argjson vacancyId "$VID" --arg org "$ORG" --arg annaEmail "$ANNA_EMAIL" --argjson annaApp "$ANNA_APP" --arg borisEmail "$BORIS_EMAIL" --arg veraEmail "$VERA_EMAIL" \
    '{vacancyId:$vacancyId, organizationId:$org, anna:{email:$annaEmail, password:"E2eSession2026x", applicationId:$annaApp}, boris:{email:$borisEmail}, vera:{email:$veraEmail, password:"E2eSession2026x"}}' > "$OUT/data.json"
cat "$OUT/data.json"

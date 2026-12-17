import type { ErrorImpact, Sentiment, Topic } from '@/shared/api/contracts';

/**
 * Synthetic Kazakh-Russian ("shala-kazakh") contact-centre dialogues for a retail bank.
 * ALL DATA IS FICTIONAL - no real customer recordings or transcripts are used.
 *
 * Line format: "C>" client / "O>" operator, then chunks separated by "|".
 * Each chunk starts with "k:" (Kazakh) or "r:" (Russian); the tag is the reference
 * language label for every word in that chunk.
 *
 * Each injection describes a realistic ASR error: `find` is the reference text,
 * `replace` is what the recogniser produced. Only meaning-changing errors are listed,
 * because these are what the review workflow is about.
 */
export interface Injection {
  line: number;
  find: string;
  replace: string;
  impact: ErrorImpact;
  explanation: string;
  topicAsr?: Topic;
  sentimentAsr?: Sentiment;
}

export interface Scenario {
  topic: Topic;
  channel: 'inbound' | 'outbound';
  sentiment: Sentiment;
  lines: string[];
  injections: Injection[];
}

export const SCENARIOS: Scenario[] = [
  {
    topic: 'card_blocking',
    channel: 'inbound',
    sentiment: 'negative',
    lines: [
      'C>k:Сәлеметсіз бе,|r:у меня карту|k:ұрлап кетті,|r:кажется',
      'O>r:Здравствуйте!|k:Қазір тексеріп берем.|r:Назовите, пожалуйста,|k:туған күніңізді',
      'C>k:Он бесінші|r:марта,|k:тоқсан екінші жыл',
      'O>k:Рахмет.|r:Карту|k:бұғаттайық па?',
      'C>k:Иә,|r:срочно|k:бұғаттаңызшы,|r:там деньги есть',
      'O>r:Карта заблокирована.|k:Жаңа карта|r:перевыпуск|k:бес жұмыс күні ішінде дайын болады',
      'C>k:Жақсы, көп рахмет',
    ],
    injections: [
      {
        line: 4,
        find: 'бұғаттаңызшы',
        replace: 'ашыңызшы',
        impact: 'intent',
        explanation: 'The request "please block it" was recognised as "please open it": the client intent is inverted.',
      },
      {
        line: 0,
        find: 'ұрлап кетті',
        replace: 'ұнап кетті',
        impact: 'sentiment',
        explanation: '"Stolen" became "liked": the fraud signal disappears and sentiment looks positive.',
        sentimentAsr: 'positive',
      },
      {
        line: 2,
        find: 'Он бесінші',
        replace: 'Он екінші',
        impact: 'entity',
        explanation: 'Day of birth used for identity verification changed from 15th to 12th.',
      },
    ],
  },
  {
    topic: 'loan',
    channel: 'outbound',
    sentiment: 'negative',
    lines: [
      'O>r:Добрый день!|k:Сізге|r:предварительно одобрен кредит|k:бес жүз мың теңгеге',
      'C>k:Жоқ,|r:спасибо,|k:маған кредит керек емес',
      'O>r:Может, подумаете?|k:Ставкасы төмен,|r:всего|k:он сегіз пайыз',
      'C>k:Жоқ,|r:я не согласен,|k:қайта хабарласпаңызшы',
      'O>r:Хорошо,|k:номеріңізді|r:в стоп-лист|k:қосамын',
    ],
    injections: [
      {
        line: 1,
        find: 'керек емес',
        replace: 'керек',
        impact: 'negation',
        explanation: '"I do not need a loan" lost its negation: the refusal looks like consent.',
        sentimentAsr: 'positive',
      },
      {
        line: 3,
        find: 'не согласен',
        replace: 'согласен',
        impact: 'negation',
        explanation: '"I do not agree" was recognised as "I agree": a refusal is counted as a sale.',
        sentimentAsr: 'neutral',
      },
      {
        line: 0,
        find: 'бес жүз мың',
        replace: 'бес мың',
        impact: 'entity',
        explanation: 'Offered amount changed from 500 000 to 5 000 tenge.',
      },
    ],
  },
  {
    topic: 'transfer',
    channel: 'inbound',
    sentiment: 'negative',
    lines: [
      'C>k:Сәлеметсіз бе, кеше|r:перевод|k:жасадым, бірақ ақша|r:не дошли',
      'O>r:Подскажите|k:сомасын|r:и номер получателя',
      'C>k:Елу мың теңге,|r:на карту брата|k:аударым жасадым',
      'O>k:Көріп тұрмын,|r:перевод в статусе обработки,|k:екі сағат ішінде түседі',
      'C>r:А если|k:түспесе,|r:что делать?',
      'O>k:Онда|r:заявку|k:толтырамыз,|r:деньги вернутся',
    ],
    injections: [
      {
        line: 0,
        find: 'не дошли',
        replace: 'дошли',
        impact: 'negation',
        explanation: '"The money did not arrive" became "the money arrived": the complaint is lost.',
        sentimentAsr: 'neutral',
      },
      {
        line: 2,
        find: 'Елу мың',
        replace: 'Бес мың',
        impact: 'entity',
        explanation: 'Transfer amount changed from 50 000 to 5 000 tenge.',
      },
      {
        line: 2,
        find: 'аударым',
        replace: 'аударма',
        impact: 'intent',
        explanation: '"Transfer" (аударым) recognised as "translation" (аударма): the topic keyword is lost.',
        topicAsr: 'other',
      },
    ],
  },
  {
    topic: 'deposit',
    channel: 'inbound',
    sentiment: 'neutral',
    lines: [
      'C>r:Добрый день,|k:депозит ашқым келеді',
      'O>k:Қандай мерзімге?|r:Есть на шесть месяцев и на год',
      'C>k:Бір жылға,|r:сумма|k:екі миллион',
      'O>k:Жылдық|r:ставка|k:он төрт пайыз,|r:капитализация ежемесячная',
      'C>r:А досрочно|k:алуға бола ма?',
      'O>k:Иә, бірақ|r:проценты|k:сақталмайды',
    ],
    injections: [
      {
        line: 0,
        find: 'ашқым',
        replace: 'жапқым',
        impact: 'intent',
        explanation: '"I want to open a deposit" became "I want to close a deposit": a false churn signal.',
        sentimentAsr: 'negative',
      },
      {
        line: 5,
        find: 'сақталмайды',
        replace: 'сақталады',
        impact: 'negation',
        explanation: 'The operator said interest is NOT kept on early withdrawal; ASR inverted it (mis-selling check fails).',
      },
      {
        line: 2,
        find: 'екі миллион',
        replace: 'екі мың',
        impact: 'entity',
        explanation: 'Deposit amount changed from 2 000 000 to 2 000 tenge.',
      },
    ],
  },
  {
    topic: 'mobile_app',
    channel: 'inbound',
    sentiment: 'neutral',
    lines: [
      'C>r:Здравствуйте,|k:қосымшаға|r:не могу зайти',
      'O>k:Қандай қате шығады?',
      'C>r:Пишет неверный код,|k:SMS келмейді',
      'O>k:Номеріңіз өзгерген жоқ па?',
      'C>k:Жоқ,|r:номер тот же',
      'O>r:Сейчас|k:кодты қайта жіберем,|r:проверьте',
      'C>k:Иә, келді,|r:всё, зашёл,|k:рахмет',
    ],
    injections: [
      {
        line: 2,
        find: 'келмейді',
        replace: 'келеді',
        impact: 'negation',
        explanation: '"SMS does not arrive" became "SMS arrives": the root cause of the incident is hidden.',
      },
      {
        line: 4,
        find: 'Жоқ,',
        replace: 'Иә,',
        impact: 'intent',
        explanation: 'Answer to "has your number changed?" flipped from "no" to "yes": a false fraud scenario.',
      },
    ],
  },
  {
    topic: 'complaint',
    channel: 'inbound',
    sentiment: 'negative',
    lines: [
      'C>r:Я третий раз звоню,|k:ешкім көмектеспейді',
      'O>k:Кешіріңіз,|r:давайте разберёмся',
      'C>k:Картадан|r:списали|k:екі рет|r:за одну покупку',
      'O>k:Сомасы қанша?',
      'C>k:Он екі мың|r:тенге,|k:дүкенде',
      'O>r:Оформляю претензию,|k:он күн ішінде|r:ответ придёт',
      'C>r:Если не вернёте,|k:шағым жазам',
    ],
    injections: [
      {
        line: 0,
        find: 'көмектеспейді',
        replace: 'көмектеседі',
        impact: 'sentiment',
        explanation: '"Nobody helps" became "everybody helps": an escalation is scored as positive feedback.',
        sentimentAsr: 'positive',
      },
      {
        line: 2,
        find: 'екі рет',
        replace: 'бір рет',
        impact: 'entity',
        explanation: '"Charged twice" became "charged once": the double-charge complaint disappears.',
        topicAsr: 'other',
      },
      {
        line: 6,
        find: 'не вернёте',
        replace: 'вернёте',
        impact: 'negation',
        explanation: 'Conditional threat to file a complaint lost its negation.',
      },
    ],
  },
  {
    topic: 'card_blocking',
    channel: 'outbound',
    sentiment: 'negative',
    lines: [
      'O>r:Добрый день, служба безопасности банка.|k:Жаңа ғана|r:операция прошла|k:үш жүз мың теңгеге',
      'C>k:Қандай операция?|r:Я ничего не оплачивал,|k:мен жасаған жоқпын',
      'O>r:Покупка в интернет-магазине|k:он минут бұрын.|r:Вы подтверждаете платёж?',
      'C>k:Жоқ, растамаймын!|r:Сразу|k:картаны жауып тастаңызшы',
      'O>k:Түсіндім,|r:транзакцию отклонили,|k:картаңыз бұғатталды',
      'C>r:Спасибо,|k:құпия деректерімді ешкімге берген жоқпын',
    ],
    injections: [
      {
        line: 1,
        find: 'жасаған жоқпын',
        replace: 'жасадым',
        impact: 'negation',
        explanation: '"I did not make it" was recognised as "I made it": a confirmed fraud alert looks authorised.',
        sentimentAsr: 'neutral',
      },
      {
        line: 3,
        find: 'растамаймын!',
        replace: 'растаймын!',
        impact: 'intent',
        explanation: '"I do not confirm" flipped to "I confirm": the antifraud verification outcome is inverted.',
        sentimentAsr: 'positive',
      },
      {
        line: 0,
        find: 'үш жүз мың',
        replace: 'үш мың',
        impact: 'entity',
        explanation: 'Suspicious transaction amount dropped from 300 000 to 3 000 tenge.',
      },
    ],
  },
  {
    topic: 'loan',
    channel: 'inbound',
    sentiment: 'neutral',
    lines: [
      'C>k:Сәлеметсіз бе,|r:по ипотеке|k:мерзімінен бұрын жабу|r:хочу сделать',
      'O>r:Здравствуйте!|k:Толық па,|r:или частичное досрочное погашение?',
      'C>k:Ішінара,|r:сумма|k:үш миллион теңге.|r:Штраф будет?',
      'O>k:Жоқ,|r:по вашему договору|k:айыппұлсыз|r:можно внести в любой день',
      'C>r:А ежемесячный платёж|k:азая ма,|r:или срок сократится?',
      'O>k:Қосымшада|r:сами выберете:|k:мерзімін қысқартуға болады',
      'C>k:Өте жақсы,|r:тогда сегодня внесу',
    ],
    injections: [
      {
        line: 3,
        find: 'айыппұлсыз',
        replace: 'айыппұлмен',
        impact: 'negation',
        explanation: '"Without penalty" became "with penalty": compliance QA flags a false mis-selling error.',
        sentimentAsr: 'negative',
      },
      {
        line: 2,
        find: 'үш миллион',
        replace: 'үш жүз мың',
        impact: 'entity',
        explanation: 'Prepayment amount changed from 3 000 000 to 300 000 tenge.',
      },
    ],
  },
  {
    topic: 'transfer',
    channel: 'inbound',
    sentiment: 'neutral',
    lines: [
      'C>r:Здравствуйте,|k:шетелге|r:SWIFT перевод|k:жібергім келеді',
      'O>k:Қай елге және|r:в какой валюте?',
      'C>r:В Германию,|k:оқу ақысына,|r:две тысячи евро',
      'O>k:Комиссиясы|r:двадцать пять евро,|k:үш жұмыс күні ішінде жетеді',
      'C>r:Если банк получателя отклонит,|k:комиссия қайтарыла ма?',
      'O>k:Өкінішке орай,|r:комиссия корреспондента|k:қайтарылмайды',
      'C>r:Понял,|k:реквизиттерді мұқият тексеремін',
    ],
    injections: [
      {
        line: 5,
        find: 'қайтарылмайды',
        replace: 'қайтарылады',
        impact: 'negation',
        explanation: 'Operator stated the correspondent fee is NOT refunded; ASR turned it into "is refunded".',
      },
      {
        line: 2,
        find: 'две тысячи',
        replace: 'двести',
        impact: 'entity',
        explanation: 'International transfer sum changed from 2 000 EUR to 200 EUR.',
      },
    ],
  },
  {
    topic: 'deposit',
    channel: 'outbound',
    sentiment: 'positive',
    lines: [
      'O>k:Қайырлы күн!|r:Срок вашего депозита|k:келесі аптада аяқталады',
      'C>r:Да, я помню.|k:Пайыздық мөлшерлеме|r:какая сейчас?',
      'O>k:Он бес пайыз|r:годовых при продлении на двенадцать месяцев',
      'C>k:Жақсы екен,|r:давайте|k:ұзартуға келісем',
      'O>r:Отлично,|k:өтінімді тіркедім,|r:подтвердите в приложении',
      'C>k:Рахмет,|r:сейчас подтвержу',
    ],
    injections: [
      {
        line: 3,
        find: 'ұзартуға',
        replace: 'жабуға',
        impact: 'intent',
        explanation: '"I agree to prolong" was recognised as "I agree to close": retention success is logged as churn.',
        sentimentAsr: 'negative',
      },
      {
        line: 2,
        find: 'Он бес пайыз',
        replace: 'Бес пайыз',
        impact: 'entity',
        explanation: 'Offered interest rate changed from 15% to 5%, distorting product offer analytics.',
      },
    ],
  },
  {
    topic: 'mobile_app',
    channel: 'inbound',
    sentiment: 'negative',
    lines: [
      'C>k:Сәлеметсіз бе,|r:после обновления|k:видео идентификациядан өте алмай жатырмын',
      'O>r:Подскажите,|k:камераңыз рұқсат берілген бе?',
      'C>k:Иә,|r:но приложение|k:бет-әлпетті танымайды,|r:сразу ошибка',
      'O>k:Жарық жақсы жерде|r:попробуйте без очков|k:және кэшті тазалаңыз',
      'C>r:Хорошо,|k:сосын құпия сөзді ауыстырғым келеді',
      'O>k:Иә,|r:после входа в профиле|k:жаңа пароль орната аласыз',
    ],
    injections: [
      {
        line: 2,
        find: 'танымайды,',
        replace: 'таниды,',
        impact: 'negation',
        explanation: '"Does not recognise the face" became "recognises the face": hides a biometric failure.',
        sentimentAsr: 'neutral',
      },
      {
        line: 4,
        find: 'ауыстырғым келеді',
        replace: 'ауыстырғым келмейді',
        impact: 'intent',
        explanation: '"I want to change the password" became "I do not want to change the password".',
      },
    ],
  },
  {
    topic: 'complaint',
    channel: 'inbound',
    sentiment: 'negative',
    lines: [
      'C>r:Добрый день,|k:өткен айдағы|r:кешбэк|k:әлі түскен жоқ',
      'O>k:Тексеріп көрейін.|r:Категория «АЗС и супермаркеты» была выбрана?',
      'C>k:Иә,|r:пять процентов обещали,|k:он бес мың теңге болу керек еді',
      'O>r:Вижу возврат по одной покупке,|k:сондықтан бонустар қайта есептелді',
      'C>r:Но возврат был только на две тысячи,|k:қалған сома қайда?',
      'O>k:Өтініш тіркедім,|r:в течение трёх дней|k:бонустарды түзетеміз',
    ],
    injections: [
      {
        line: 0,
        find: 'түскен жоқ',
        replace: 'түсті',
        impact: 'negation',
        explanation: '"Cashback has not arrived yet" became "cashback arrived": complaint trigger disappears.',
        sentimentAsr: 'positive',
        topicAsr: 'other',
      },
      {
        line: 2,
        find: 'он бес мың',
        replace: 'бес мың',
        impact: 'entity',
        explanation: 'Disputed cashback amount changed from 15 000 to 5 000 tenge.',
      },
    ],
  },
];

export const OPERATORS = [
  'Aigerim S.',
  'Daniyar K.',
  'Madina T.',
  'Yerlan B.',
  'Saule N.',
  'Timur A.',
  'Nurlan M.',
  'Kamila R.',
  'Arman Zh.',
  'Dinara K.',
];

export const TOPIC_QUEUES: Record<Topic, string> = {
  card_blocking: 'Cards & Antifraud',
  loan: 'Retail Lending',
  transfer: 'Payments & SWIFT',
  deposit: 'Savings & Wealth',
  mobile_app: 'Digital Support',
  complaint: 'Customer Care QA',
  other: 'General Desk',
};

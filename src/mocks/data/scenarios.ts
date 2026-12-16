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
];

export const OPERATORS = ['Aigerim S.', 'Daniyar K.', 'Madina T.', 'Yerlan B.', 'Saule N.', 'Timur A.'];

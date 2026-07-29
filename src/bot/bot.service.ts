import { Injectable, OnModuleInit } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import * as TelegramBotAPI from "node-telegram-bot-api";
import { Student, StudentDocument } from "./schema/bot.schema";

const TelegramBot: any = TelegramBotAPI;
const TOTAL_QUESTIONS = 10;

@Injectable()
export class BotService implements OnModuleInit {
  private bot: any;

  constructor(
    @InjectModel(Student.name) private studentModel: Model<StudentDocument>,
  ) {
    this.bot = new TelegramBot(process.env.BOT_TOKEN, { polling: true });
  }

  onModuleInit() {
    this.handleMessage();
  }

  private generateQuestion(): { text: string; answer: number } {
    const ops = ["+", "-", "×"];
    const op = ops[Math.floor(Math.random() * ops.length)];
    let a: number, b: number, answer: number;

    if (op === "+") {
      a = Math.floor(Math.random() * 50) + 1;
      b = Math.floor(Math.random() * 50) + 1;
      answer = a + b;
    } else if (op === "-") {
      a = Math.floor(Math.random() * 50) + 10;
      b = Math.floor(Math.random() * a);
      answer = a - b;
    } else {
      a = Math.floor(Math.random() * 12) + 1;
      b = Math.floor(Math.random() * 12) + 1;
      answer = a * b;
    }

    return { text: `${a} ${op} ${b} = ?`, answer };
  }

  private async startQuiz(chatId: number, firstName: string) {
    const question = this.generateQuestion();

    const student = await this.studentModel.findOneAndUpdate(
      { chatId },
      {
        chatId,
        firstName,
        isTesting: true,
        currentQuestion: 1,
        correctAnswers: 0,
        currentAnswer: question.answer,
      },
      { upsert: true, new: true },
    );

    await this.bot.sendMessage(
      chatId,
      `Savol ${student.currentQuestion}/${TOTAL_QUESTIONS}\n\n${question.text}`,
    );
  }

  private async askNextQuestion(chatId: number, student: StudentDocument) {
    const question = this.generateQuestion();

    student.currentAnswer = question.answer;
    await student.save();

    await this.bot.sendMessage(
      chatId,
      `Savol ${student.currentQuestion}/${TOTAL_QUESTIONS}\n\n${question.text}`,
    );
  }

  private async finishQuiz(chatId: number, student: StudentDocument) {
    student.isTesting = false;
    const correct = student.correctAnswers ?? 0;
     student.save()

    await this.bot.sendMessage(
      chatId,
      `🎉 Test tugadi!\n\n📚 Savollar: ${TOTAL_QUESTIONS}\n✅ To'g'ri javob: ${correct}\n❌ Noto'g'ri javob: ${TOTAL_QUESTIONS - correct}`,
      {
        reply_markup: {
          keyboard: [[{ text: "🔄 Yana ishlash" }]],
          resize_keyboard: true,
        },
      },
    );
  }

  handleMessage() {
    this.bot.on("message", async (msg: any) => {
      const chatId = msg.chat.id;
      const text: string | undefined = msg.text?.trim();
      const firstName = msg.chat.first_name ?? "Foydalanuvchi";

      let student = await this.studentModel.findOne({ chatId });

      if (text === "/start" || text === "🔄 Yana ishlash") {
        await this.startQuiz(chatId, firstName);
        return;
      }
      if (!student || !student.isTesting) {
        await this.bot.sendMessage(chatId, "Testni boshlash uchun /start bosing.");
        return;
      }

      const userAnswer = Number(text);
      if (Number.isNaN(userAnswer)) {
        await this.bot.sendMessage(chatId, "Iltimos, faqat son kiriting.");
        return;
      }

      if (userAnswer === student.currentAnswer) {
        student.correctAnswers = (student.correctAnswers ?? 0) + 1;
        await this.bot.sendMessage(chatId, "✅ To'g'ri!");
      } else {
        await this.bot.sendMessage(
          chatId,
          `❌ Noto'g'ri. To'g'ri javob: ${student.currentAnswer}`,
        );
      }

      student.currentQuestion = (student.currentQuestion ?? 0) + 1;
      await student.save();

      if ((student.currentQuestion ?? 0) <= TOTAL_QUESTIONS) {
        await this.askNextQuestion(chatId, student);
      } else {
        await this.finishQuiz(chatId, student);
      }
    });
  }
}
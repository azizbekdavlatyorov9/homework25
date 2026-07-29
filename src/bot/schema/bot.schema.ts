import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type StudentDocument = HydratedDocument<Student>;

@Schema()
export class Student {
  @Prop({ type: Number })
  chatId!: number;

  @Prop({ type: String })
  firstName!: string;

  @Prop({ type: Number, default: 0 })
  currentQuestion: number | undefined;

  @Prop({ type: Number, default: 0 })
  correctAnswers: number | undefined;

  @Prop({ type: Number })
  currentAnswer: number | undefined;

  @Prop({ type: Boolean, default: false })
  isTesting: boolean | undefined;
}

export const StudentSchema = SchemaFactory.createForClass(Student);
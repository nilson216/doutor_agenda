"use server";

import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { appointmentsTable, patientsTable } from "@/db/schema";
import { protectedWithClinicActionClient } from "@/lib/next-safe-action";

import { getAvailableTimes } from "../get-available-times";
import { addAppointmentSchema } from "./schema";

dayjs.extend(utc);

export const addAppointment = protectedWithClinicActionClient
  .schema(addAppointmentSchema)
  .action(async ({ parsedInput, ctx }) => {
    const patient = await db.query.patientsTable.findFirst({
      where: eq(patientsTable.id, parsedInput.patientId),
    });
    if (!patient) {
      throw new Error("Paciente não encontrado");
    }
    if (patient.clinicId !== ctx.user.clinic.id) {
      throw new Error("Paciente não encontrado");
    }
    // parsedInput.date é a meia-noite do dia escolhido no fuso do usuário. O
    // servidor roda em UTC na Vercel, então o dia e o horário são montados
    // nesse fuso, não no do servidor.
    const appointmentDate = dayjs(parsedInput.date).utcOffset(
      parsedInput.utcOffsetInMinutes,
    );
    const availableTimes = await getAvailableTimes({
      doctorId: parsedInput.doctorId,
      date: appointmentDate.format("YYYY-MM-DD"),
      utcOffsetInMinutes: parsedInput.utcOffsetInMinutes,
    });
    if (!availableTimes?.data) {
      throw new Error("No available times");
    }
    const isTimeAvailable = availableTimes.data?.some(
      (time) => time.value === parsedInput.time && time.available,
    );
    if (!isTimeAvailable) {
      throw new Error("Time not available");
    }
    const appointmentDateTime = appointmentDate
      .set("hour", parseInt(parsedInput.time.split(":")[0]))
      .set("minute", parseInt(parsedInput.time.split(":")[1]))
      .toDate();

    await db.insert(appointmentsTable).values({
      ...parsedInput,
      clinicId: ctx.user.clinic.id,
      date: appointmentDateTime,
    });

    revalidatePath("/appointments");
    revalidatePath("/dashboard");
  });
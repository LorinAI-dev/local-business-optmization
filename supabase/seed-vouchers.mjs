// seed-vouchers.mjs
//
// Run with:  node seed-vouchers.mjs
//
// This script will:
// 1) Call claim-start for each user
// 2) Read OTP from otp_requests
// 3) Call claim-verify to generate a voucher in vouchers

import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

// Read env vars from supabase/.env
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY; // same as frontend

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !SUPABASE_ANON_KEY) {
  throw new Error('Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / SUPABASE_ANON_KEY env vars');
}

// Supabase client (service role) to read otp_requests
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const FUNCTIONS_URL = `${SUPABASE_URL}/functions/v1`;

// Example users – extend this list with your 20 users
const users = [

{ name: 'Liam Costa', email: 'liam.costa1@example.com', phone: '+35190000101', dob: '1991-02-11' },
{ name: 'Amelia Duarte', email: 'amelia.duarte2@example.com', phone: '+35190000102', dob: '1998-07-22' },
{ name: 'Noah Figueiredo', email: 'noah.figueiredo3@example.com', phone: '+35190000103', dob: '1987-10-19' },
{ name: 'Emma Gouveia', email: 'emma.gouveia4@example.com', phone: '+35190000104', dob: '1995-04-06' },
{ name: 'Oliver Matos', email: 'oliver.matos5@example.com', phone: '+35190000105', dob: '1992-12-28' },

{ name: 'Sophia Teixeira', email: 'sophia.teixeira6@example.com', phone: '+35190000106', dob: '1999-01-14' },
{ name: 'Elijah Rocha', email: 'elijah.rocha7@example.com', phone: '+35190000107', dob: '1985-03-18' },
{ name: 'Isabella Vieira', email: 'isabella.vieira8@example.com', phone: '+35190000108', dob: '1983-08-25' },
{ name: 'Lucas Barros', email: 'lucas.barros9@example.com', phone: '+35190000109', dob: '1989-05-02' },
{ name: 'Mia Rebelo', email: 'mia.rebelo10@example.com', phone: '+35190000110', dob: '1993-09-29' },

{ name: 'Mateo Santos', email: 'mateo.santos11@example.com', phone: '+34910001101', dob: '1994-02-09' },
{ name: 'Charlotte Ramos', email: 'charlotte.ramos12@example.com', phone: '+34910001102', dob: '1997-06-13' },
{ name: 'Levi Morales', email: 'levi.morales13@example.com', phone: '+34910001103', dob: '1984-11-30' },
{ name: 'Ava Blanco', email: 'ava.blanco14@example.com', phone: '+34910001104', dob: '1996-01-27' },
{ name: 'James Castillo', email: 'james.castillo15@example.com', phone: '+34910001105', dob: '1990-07-01' },

{ name: 'Harper Méndez', email: 'harper.mendez16@example.com', phone: '+34910001106', dob: '1982-10-18' },
{ name: 'Benjamin Rojas', email: 'benjamin.rojas17@example.com', phone: '+34910001107', dob: '1998-03-11' },
{ name: 'Ella Navarro', email: 'ella.navarro18@example.com', phone: '+34910001108', dob: '1986-12-04' },
{ name: 'Henry Molina', email: 'henry.molina19@example.com', phone: '+34910001109', dob: '1995-05-31' },
{ name: 'Scarlett Peña', email: 'scarlett.pena20@example.com', phone: '+34910001110', dob: '1991-09-07' },

{ name: 'William Martin', email: 'william.martin21@example.com', phone: '+33170002101', dob: '1988-02-23' },
{ name: 'Evelyn Bernard', email: 'evelyn.bernard22@example.com', phone: '+33170002102', dob: '1996-10-19' },
{ name: 'Alexander Dubois', email: 'alexander.dubois23@example.com', phone: '+33170002103', dob: '1990-12-01' },
{ name: 'Aria Fontaine', email: 'aria.fontaine24@example.com', phone: '+33170002104', dob: '1989-06-14' },
{ name: 'Michael Marchand', email: 'michael.marchand25@example.com', phone: '+33170002105', dob: '1983-04-03' },

{ name: 'Luna Girard', email: 'luna.girard26@example.com', phone: '+33170002106', dob: '1994-08-26' },
{ name: 'Daniel Lefevre', email: 'daniel.lefevre27@example.com', phone: '+33170002107', dob: '1987-03-08' },
{ name: 'Camila Moreau', email: 'camila.moreau28@example.com', phone: '+33170002108', dob: '2000-01-11' },
{ name: 'Sebastian Renault', email: 'sebastian.renault29@example.com', phone: '+33170002109', dob: '1992-05-05' },
{ name: 'Grace Bonnet', email: 'grace.bonnet30@example.com', phone: '+33170002110', dob: '1997-11-13' },

{ name: 'Logan Bakker', email: 'logan.bakker31@example.com', phone: '+31610003101', dob: '1986-12-21' },
{ name: 'Chloe van Dijk', email: 'chloe.vandijk32@example.com', phone: '+31610003102', dob: '1994-08-30' },
{ name: 'Jackson de Vries', email: 'jackson.devries33@example.com', phone: '+31610003103', dob: '1988-05-09' },
{ name: 'Sofia Visser', email: 'sofia.visser34@example.com', phone: '+31610003104', dob: '1993-10-12' },
{ name: 'Aiden Smit', email: 'aiden.smit35@example.com', phone: '+31610003105', dob: '1999-02-17' },

{ name: 'Emily Brouwer', email: 'emily.brouwer36@example.com', phone: '+31610003106', dob: '1985-03-28' },
{ name: 'Ethan Mulder', email: 'ethan.mulder37@example.com', phone: '+31610003107', dob: '1997-07-24' },
{ name: 'Abigail Jansen', email: 'abigail.jansen38@example.com', phone: '+31610003108', dob: '1990-11-16' },
{ name: 'Mason Hoekstra', email: 'mason.hoekstra39@example.com', phone: '+31610003109', dob: '1982-12-02' },
{ name: 'Ella Kuipers', email: 'ella.kuipers40@example.com', phone: '+31610003110', dob: '1991-04-20' },

{ name: 'Owen Weber', email: 'owen.weber41@example.com', phone: '+49151004101', dob: '1987-03-19' },
{ name: 'Layla Fischer', email: 'layla.fischer42@example.com', phone: '+49151004102', dob: '1998-09-14' },
{ name: 'David Schmidt', email: 'david.schmidt43@example.com', phone: '+49151004103', dob: '1994-06-10' },
{ name: 'Victoria Braun', email: 'victoria.braun44@example.com', phone: '+49151004104', dob: '1983-11-29' },
{ name: 'Joseph Krüger', email: 'joseph.kruger45@example.com', phone: '+49151004105', dob: '1989-07-03' },

{ name: 'Nora Hoffmann', email: 'nora.hoffmann46@example.com', phone: '+49151004106', dob: '1996-05-27' },
{ name: 'Samuel Klein', email: 'samuel.klein47@example.com', phone: '+49151004107', dob: '1984-02-15' },
{ name: 'Hannah Zimmer', email: 'hannah.zimmer48@example.com', phone: '+49151004108', dob: '1990-10-08' },
{ name: 'Jack Wolf', email: 'jack.wolf49@example.com', phone: '+49151004109', dob: '1988-04-05' },
{ name: 'Aurora Peters', email: 'aurora.peters50@example.com', phone: '+49151004110', dob: '1993-01-18' },

{ name: 'Wyatt Nielsen', email: 'wyatt.nielsen51@example.com', phone: '+46700005101', dob: '1982-03-11' },
{ name: 'Zoe Lindström', email: 'zoe.lindstrom52@example.com', phone: '+46700005102', dob: '1995-06-30' },
{ name: 'Luke Karlsson', email: 'luke.karlsson53@example.com', phone: '+46700005103', dob: '1999-07-26' },
{ name: 'Stella Björk', email: 'stella.bjork54@example.com', phone: '+46700005104', dob: '1983-09-20' },
{ name: 'Hunter Berg', email: 'hunter.berg55@example.com', phone: '+46700005105', dob: '1991-02-02' },

{ name: 'Addison Andersson', email: 'addison.andersson56@example.com', phone: '+46700005106', dob: '1997-03-07' },
{ name: 'Matthew Lund', email: 'matthew.lund57@example.com', phone: '+46700005107', dob: '1984-10-13' },
{ name: 'Ella Svensson', email: 'ella.svensson58@example.com', phone: '+46700005108', dob: '1992-11-16' },
{ name: 'Jayden Henriksson', email: 'jayden.henriksson59@example.com', phone: '+46700005109', dob: '1994-04-30' },
{ name: 'Leah Dahl', email: 'leah.dahl60@example.com', phone: '+46700005110', dob: '1986-08-01' },

{ name: 'Caleb Sørensen', email: 'caleb.sorensen61@example.com', phone: '+45201206101', dob: '1985-09-28' },
{ name: 'Samantha Nielsen', email: 'samantha.nielsen62@example.com', phone: '+45201206102', dob: '1997-02-21' },
{ name: 'Anthony Madsen', email: 'anthony.madsen63@example.com', phone: '+45201206103', dob: '1993-11-06' },
{ name: 'Hannah Kristensen', email: 'hannah.kristensen64@example.com', phone: '+45201206104', dob: '1989-06-15' },
{ name: 'Wyatt Mortensen', email: 'wyatt.mortensen65@example.com', phone: '+45201206105', dob: '1996-04-24' },

{ name: 'Sofia Olesen', email: 'sofia.olesen66@example.com', phone: '+45201206106', dob: '1990-03-19' },
{ name: 'Grayson Clausen', email: 'grayson.clausen67@example.com', phone: '+45201206107', dob: '1984-01-29' },
{ name: 'Harper Thomsen', email: 'harper.thomsen68@example.com', phone: '+45201206108', dob: '1998-07-08' },
{ name: 'Isaac Bundgaard', email: 'isaac.bundgaard69@example.com', phone: '+45201206109', dob: '1995-05-03' },
{ name: 'Victoria Friis', email: 'victoria.friis70@example.com', phone: '+45201206110', dob: '1988-10-11' },

{ name: 'Julian Silva', email: 'julian.silva71@example.com', phone: '+558599900101', dob: '1994-08-09' },
{ name: 'Ariana Souza', email: 'ariana.souza72@example.com', phone: '+558599900102', dob: '1997-03-17' },
{ name: 'Gabriel Batista', email: 'gabriel.batista73@example.com', phone: '+558599900103', dob: '1992-11-05' },
{ name: 'Emily Carvalho', email: 'emily.carvalho74@example.com', phone: '+558599900104', dob: '1985-09-16' },
{ name: 'Logan Azevedo', email: 'logan.azevedo75@example.com', phone: '+558599900105', dob: '1988-02-06' },

{ name: 'Harper Barcellos', email: 'harper.barcellos76@example.com', phone: '+558599900106', dob: '1999-06-28' },
{ name: 'Levi Moraes', email: 'levi.moraes77@example.com', phone: '+558599900107', dob: '1983-12-23' },
{ name: 'Evelyn Castro', email: 'evelyn.castro78@example.com', phone: '+558599900108', dob: '1991-03-12' },
{ name: 'Benjamin Fonseca', email: 'benjamin.fonseca79@example.com', phone: '+558599900109', dob: '1995-04-17' },
{ name: 'Mila Paiva', email: 'mila.paiva80@example.com', phone: '+558599900110', dob: '1996-10-29' },

{ name: 'Nathan Johnson', email: 'nathan.johnson81@example.com', phone: '+12025550811', dob: '1987-05-15' },
{ name: 'Lily Thompson', email: 'lily.thompson82@example.com', phone: '+12025550812', dob: '1990-12-19' },
{ name: 'Ethan White', email: 'ethan.white83@example.com', phone: '+12025550813', dob: '1993-08-22' },
{ name: 'Victoria Harris', email: 'victoria.harris84@example.com', phone: '+12025550814', dob: '1984-09-26' },
{ name: 'Jacob Clark', email: 'jacob.clark85@example.com', phone: '+12025550815', dob: '1999-03-03' },

{ name: 'Hannah Lewis', email: 'hannah.lewis86@example.com', phone: '+12025550816', dob: '1994-01-22' },
{ name: 'Michael Walker', email: 'michael.walker87@example.com', phone: '+12025550817', dob: '1986-07-30' },
{ name: 'Scarlett Young', email: 'scarlett.young88@example.com', phone: '+12025550818', dob: '1997-02-04' },
{ name: 'Sebastian Hall', email: 'sebastian.hall89@example.com', phone: '+12025550819', dob: '1985-11-27' },
{ name: 'Zoey Adams', email: 'zoey.adams90@example.com', phone: '+12025550820', dob: '1991-04-01' },

{ name: 'Mateo Wilson', email: 'mateo.wilson91@example.com', phone: '+16475550901', dob: '1998-02-12' },
{ name: 'Ava Green', email: 'ava.green92@example.com', phone: '+16475550902', dob: '1989-05-23' },
{ name: 'Isaac King', email: 'isaac.king93@example.com', phone: '+16475550903', dob: '1993-11-09' },
{ name: 'Madison Wright', email: 'madison.wright94@example.com', phone: '+16475550904', dob: '1983-06-17' },
{ name: 'Logan Scott', email: 'logan.scott95@example.com', phone: '+16475550905', dob: '1996-08-25' },

{ name: 'Penelope Baker', email: 'penelope.baker96@example.com', phone: '+16475550906', dob: '1994-04-30' },
{ name: 'Joseph Ramirez', email: 'joseph.ramirez97@example.com', phone: '+16475550907', dob: '1990-07-13' },
{ name: 'Lillian Carter', email: 'lillian.carter98@example.com', phone: '+16475550908', dob: '1985-10-24' },
{ name: 'Hudson Mitchell', email: 'hudson.mitchell99@example.com', phone: '+16475550909', dob: '1999-09-05' },
{ name: 'Stella Perez', email: 'stella.perez100@example.com', phone: '+16475550910', dob: '1987-03-08' },

{ name: 'Diego Correia', email: 'diego.correia101@example.com', phone: '+35190000201', dob: '1990-05-17' },
{ name: 'Beatriz Nogueira', email: 'beatriz.nogueira102@example.com', phone: '+35190000202', dob: '1994-11-09' },
{ name: 'Rafael Loureiro', email: 'rafael.loureiro103@example.com', phone: '+35190000203', dob: '1986-03-29' },
{ name: 'Inês Morgado', email: 'ines.morgado104@example.com', phone: '+35190000204', dob: '1998-01-06' },
{ name: 'Gonçalo Tavares', email: 'goncalo.tavares105@example.com', phone: '+35190000205', dob: '1983-07-12' },
{ name: 'Carolina Pires', email: 'carolina.pires106@example.com', phone: '+35190000206', dob: '1992-09-03' },
{ name: 'Tiago Lemos', email: 'tiago.lemos107@example.com', phone: '+35190000207', dob: '1989-12-21' },

{ name: 'Javier Ortega', email: 'javier.ortega108@example.com', phone: '+34910001201', dob: '1993-04-25' },
{ name: 'Lucia Herrera', email: 'lucia.herrera109@example.com', phone: '+34910001202', dob: '1985-06-18' },
{ name: 'Sergio Dominguez', email: 'sergio.dominguez110@example.com', phone: '+34910001203', dob: '1997-02-11' },
{ name: 'Natalia Cruz', email: 'natalia.cruz111@example.com', phone: '+34910001204', dob: '1988-10-30' },
{ name: 'Pablo Iglesias', email: 'pablo.iglesias112@example.com', phone: '+34910001205', dob: '1991-01-27' },

{ name: 'Clara Petit', email: 'clara.petit113@example.com', phone: '+33170002201', dob: '1987-08-19' },
{ name: 'Thomas Garnier', email: 'thomas.garnier114@example.com', phone: '+33170002202', dob: '1995-03-14' },
{ name: 'Juliette Leclerc', email: 'juliette.leclerc115@example.com', phone: '+33170002203', dob: '1999-09-05' },
{ name: 'Arthur Colin', email: 'arthur.colin116@example.com', phone: '+33170002204', dob: '1984-11-22' },
{ name: 'Camille Perrot', email: 'camille.perrot117@example.com', phone: '+33170002205', dob: '1992-06-07' },
{ name: 'Lucas Roche', email: 'lucas.roche118@example.com', phone: '+33170002206', dob: '1981-12-18' },
{ name: 'Manon Chevalier', email: 'manon.chevalier119@example.com', phone: '+33170002207', dob: '1996-05-02' },
{ name: 'Adrien Fabre', email: 'adrien.fabre120@example.com', phone: '+33170002208', dob: '1989-04-09' },

{ name: 'Sven de Groot', email: 'sven.degroot121@example.com', phone: '+31610003201', dob: '1988-02-16' },
{ name: 'Nina van Leeuwen', email: 'nina.vanleeuwen122@example.com', phone: '+31610003202', dob: '1993-09-12' },
{ name: 'Ruben Vermeulen', email: 'ruben.vermeulen123@example.com', phone: '+31610003203', dob: '1990-01-30' },
{ name: 'Fleur den Hartog', email: 'fleur.denhartog124@example.com', phone: '+31610003204', dob: '1997-07-08' },
{ name: 'Koen de Boer', email: 'koen.deboer125@example.com', phone: '+31610003205', dob: '1984-06-03' },
{ name: 'Lara Willems', email: 'lara.willems126@example.com', phone: '+31610003206', dob: '1996-11-25' },

{ name: 'Erik Andersen', email: 'erik.andersen127@example.com', phone: '+45201206201', dob: '1985-01-19' },
{ name: 'Maja Holm', email: 'maja.holm128@example.com', phone: '+45201206202', dob: '1994-03-05' },
{ name: 'Kasper Dahl', email: 'kasper.dahl129@example.com', phone: '+45201206203', dob: '1992-12-02' },

{ name: 'Tobias Olsson', email: 'tobias.olsson130@example.com', phone: '+46700005201', dob: '1983-05-28' },
{ name: 'Ida Sandberg', email: 'ida.sandberg131@example.com', phone: '+46700005202', dob: '1998-09-16' },
{ name: 'Filip Lundqvist', email: 'filip.lundqvist132@example.com', phone: '+46700005203', dob: '1990-07-21' },
{ name: 'Agnes Ekström', email: 'agnes.ekstrom133@example.com', phone: '+46700005204', dob: '1996-01-10' },

{ name: 'Jonas Nilsen', email: 'jonas.nilsen134@example.com', phone: '+47980005201', dob: '1987-10-01' },
{ name: 'Mia Johansen', email: 'mia.johansen135@example.com', phone: '+47980005202', dob: '1995-02-28' },
{ name: 'Anders Haugen', email: 'anders.haugen136@example.com', phone: '+47980005203', dob: '1984-08-04' },
{ name: 'Sara Lunde', email: 'sara.lunde137@example.com', phone: '+47980005204', dob: '1991-11-07' },

{ name: 'Otso Laine', email: 'otso.laine138@example.com', phone: '+35840100221', dob: '1982-04-13' },
{ name: 'Emilia Koskinen', email: 'emilia.koskinen139@example.com', phone: '+35840100222', dob: '1994-01-24' },
{ name: 'Aleksi Heikkinen', email: 'aleksi.heikkinen140@example.com', phone: '+35840100223', dob: '1990-09-18' },

{ name: 'Patrick O\'Sullivan', email: 'patrick.osullivan141@example.com', phone: '+35385120221', dob: '1989-12-29' },
{ name: 'Ciara Byrne', email: 'ciara.byrne142@example.com', phone: '+35385120222', dob: '1993-08-03' },
{ name: 'Declan Doyle', email: 'declan.doyle143@example.com', phone: '+35385120223', dob: '1997-06-26' },

{ name: 'Bram Janssens', email: 'bram.janssens144@example.com', phone: '+32470120221', dob: '1986-03-07' },
{ name: 'Lise Verhoeven', email: 'lise.verhoeven145@example.com', phone: '+32470120222', dob: '1991-07-19' },
{ name: 'Maarten De Smet', email: 'maarten.desmet146@example.com', phone: '+32470120223', dob: '1998-10-25' },

{ name: 'Chiara Bianchi', email: 'chiara.bianchi147@example.com', phone: '+39349110221', dob: '1990-01-02' },
{ name: 'Lorenzo Ricci', email: 'lorenzo.ricci148@example.com', phone: '+39349110222', dob: '1985-09-14' },
{ name: 'Sara Conti', email: 'sara.conti149@example.com', phone: '+39349110223', dob: '1996-02-08' },
{ name: 'Matteo Gallo', email: 'matteo.gallo150@example.com', phone: '+39349110224', dob: '1993-05-30' },
{ name: 'Giulia Ferraro', email: 'giulia.ferraro151@example.com', phone: '+39349110225', dob: '1988-11-11' },

{ name: 'Hans Keller', email: 'hans.keller152@example.com', phone: '+41790002221', dob: '1984-06-01' },
{ name: 'Sophie Meier', email: 'sophie.meier153@example.com', phone: '+41790002222', dob: '1995-10-27' },
{ name: 'Lukas Roth', email: 'lukas.roth154@example.com', phone: '+41790002223', dob: '1992-03-15' },
{ name: 'Nina Baumann', email: 'nina.baumann155@example.com', phone: '+41790002224', dob: '1987-08-06' },

{ name: 'Tobias Huber', email: 'tobias.huber156@example.com', phone: '+43660002221', dob: '1983-02-20' },
{ name: 'Anna Leitner', email: 'anna.leitner157@example.com', phone: '+43660002222', dob: '1996-09-23' },
{ name: 'Felix Brandl', email: 'felix.brandl158@example.com', phone: '+43660002223', dob: '1990-05-11' },

{ name: 'Liam Kingi', email: 'liam.kingi159@example.com', phone: '+64220000221', dob: '1994-07-28' },
{ name: 'Aria McKenzie', email: 'aria.mckenzie160@example.com', phone: '+64220000222', dob: '1988-10-02' },
{ name: 'Mason Rangi', email: 'mason.rangi161@example.com', phone: '+64220000223', dob: '1997-01-19' },

{ name: 'Ethan O\'Connor', email: 'ethan.oconnor162@example.com', phone: '+61452000221', dob: '1989-11-09' },
{ name: 'Zara Williams', email: 'zara.williams163@example.com', phone: '+61452000222', dob: '1993-02-14' },
{ name: 'Cooper Harris', email: 'cooper.harris164@example.com', phone: '+61452000223', dob: '1998-06-22' },
{ name: 'Isla Thompson', email: 'isla.thompson165@example.com', phone: '+61452000224', dob: '1985-09-03' },

{ name: 'Diego Alvarez', email: 'diego.alvarez166@example.com', phone: '+52551130221', dob: '1986-01-18' },
{ name: 'Mariana Lozano', email: 'mariana.lozano167@example.com', phone: '+52551130222', dob: '1991-05-09' },
{ name: 'Luis Herrera', email: 'luis.herrera168@example.com', phone: '+52551130223', dob: '1994-07-27' },
{ name: 'Camila Vargas', email: 'camila.vargas169@example.com', phone: '+52551130224', dob: '1999-03-06' },

{ name: 'Bruno González', email: 'bruno.gonzalez170@example.com', phone: '+54911600221', dob: '1982-02-04' },
{ name: 'Valentina Rivas', email: 'valentina.rivas171@example.com', phone: '+54911600222', dob: '1997-09-29' },
{ name: 'Santiago Paredes', email: 'santiago.paredes172@example.com', phone: '+54911600223', dob: '1993-11-13' },

{ name: 'Matias Fuentes', email: 'matias.fuentes173@example.com', phone: '+56988000221', dob: '1987-06-30' },
{ name: 'Isidora Rojas', email: 'isidora.rojas174@example.com', phone: '+56988000222', dob: '1992-10-07' },

{ name: 'Thabo Mokoena', email: 'thabo.mokoena175@example.com', phone: '+27821240221', dob: '1984-05-16' },
{ name: 'Naledi Dlamini', email: 'naledi.dlamini176@example.com', phone: '+27821240222', dob: '1998-12-01' },

{ name: 'Chinedu Okafor', email: 'chinedu.okafor177@example.com', phone: '+234803100221', dob: '1985-08-14' },
{ name: 'Amara Eze', email: 'amara.eze178@example.com', phone: '+234803100222', dob: '1994-04-26' },

{ name: 'Kevin Njoroge', email: 'kevin.njoroge179@example.com', phone: '+25471300221', dob: '1989-07-05' },
{ name: 'Wanjiru Mwangi', email: 'wanjiru.mwangi180@example.com', phone: '+25471300222', dob: '1996-03-01' },

{ name: 'Omar Al Mansouri', email: 'omar.almansouri181@example.com', phone: '+97150130221', dob: '1983-01-23' },
{ name: 'Layla Al Zahra', email: 'layla.alzahra182@example.com', phone: '+97150130222', dob: '1992-06-04' },

{ name: 'Fahd Al Saud', email: 'fahd.alsaud183@example.com', phone: '+96650130221', dob: '1987-09-11' },
{ name: 'Aisha Al Harbi', email: 'aisha.alharbi184@example.com', phone: '+96650130222', dob: '1995-02-07' },

{ name: 'Yonatan Cohen', email: 'yonatan.cohen185@example.com', phone: '+97250130221', dob: '1986-03-22' },
{ name: 'Noa Levi', email: 'noa.levi186@example.com', phone: '+97250130222', dob: '1993-08-18' },

{ name: 'Nikos Papadopoulos', email: 'nikos.papadopoulos187@example.com', phone: '+30694100221', dob: '1982-11-02' },
{ name: 'Eleni Georgiou', email: 'eleni.georgiou188@example.com', phone: '+30694100222', dob: '1997-05-08' },

{ name: 'Andrei Popescu', email: 'andrei.popescu189@example.com', phone: '+40723000221', dob: '1988-02-25' },
{ name: 'Ioana Stan', email: 'ioana.stan190@example.com', phone: '+40723000222', dob: '1994-09-19' },

{ name: 'Bence Kovacs', email: 'bence.kovacs191@example.com', phone: '+36301300221', dob: '1991-06-10' },
{ name: 'Zsofia Nagy', email: 'zsofia.nagy192@example.com', phone: '+36301300222', dob: '1998-01-31' },

{ name: 'Piotr Zielinski', email: 'piotr.zielinski193@example.com', phone: '+48501300221', dob: '1983-04-04' },
{ name: 'Magda Kowalczyk', email: 'magda.kowalczyk194@example.com', phone: '+48501300222', dob: '1992-07-27' },

{ name: 'Jan Novak', email: 'jan.novak195@example.com', phone: '+42060200221', dob: '1986-09-03' },
{ name: 'Eva Svobodova', email: 'eva.svobodova196@example.com', phone: '+42060200222', dob: '1995-12-15' },

{ name: 'Peter Horvath', email: 'peter.horvath197@example.com', phone: '+42190200221', dob: '1987-08-22' },
{ name: 'Martina Kralova', email: 'martina.kralova198@example.com', phone: '+42190200222', dob: '1993-03-27' },

{ name: 'Ivan Marin', email: 'ivan.marin199@example.com', phone: '+38591600221', dob: '1984-01-08' },
{ name: 'Maja Kovač', email: 'maja.kovac200@example.com', phone: '+38591600222', dob: '1996-10-20' },

{ name: 'Leonardo Pinto', email: 'leonardo.pinto201@example.com', phone: '+35190000301', dob: '1993-04-14' },
{ name: 'Marta Faria', email: 'marta.faria202@example.com', phone: '+35190000302', dob: '1987-06-27' },
{ name: 'Ricardo Seabra', email: 'ricardo.seabra203@example.com', phone: '+35190000303', dob: '1998-02-19' },
{ name: 'Andreia Vilar', email: 'andreia.vilar204@example.com', phone: '+35190000304', dob: '1984-11-08' },
{ name: 'Joana Cunha', email: 'joana.cunha205@example.com', phone: '+35190000305', dob: '1991-08-03' },

{ name: 'Marcos Palacios', email: 'marcos.palacios206@example.com', phone: '+34910001301', dob: '1985-10-12' },
{ name: 'Daniela Serrano', email: 'daniela.serrano207@example.com', phone: '+34910001302', dob: '1996-05-15' },
{ name: 'Hugo Caballero', email: 'hugo.caballero208@example.com', phone: '+34910001303', dob: '1989-03-04' },
{ name: 'Julia Solis', email: 'julia.solis209@example.com', phone: '+34910001304', dob: '1993-12-28' },
{ name: 'Raul Benitez', email: 'raul.benitez210@example.com', phone: '+34910001305', dob: '1990-07-09' },

{ name: 'Adrien Masson', email: 'adrien.masson211@example.com', phone: '+33170002301', dob: '1988-09-21' },
{ name: 'Clémence Renaud', email: 'clemence.renaud212@example.com', phone: '+33170002302', dob: '1997-01-14' },
{ name: 'Julien Caron', email: 'julien.caron213@example.com', phone: '+33170002303', dob: '1994-10-07' },
{ name: 'Emma Delaunay', email: 'emma.delaunay214@example.com', phone: '+33170002304', dob: '1986-04-03' },
{ name: 'Marc Pelletier', email: 'marc.pelletier215@example.com', phone: '+33170002305', dob: '1982-12-15' },

{ name: 'Daan Groot', email: 'daan.groot216@example.com', phone: '+31610003301', dob: '1995-03-26' },
{ name: 'Merel Vos', email: 'merel.vos217@example.com', phone: '+31610003302', dob: '1999-07-18' },
{ name: 'Tim Schouten', email: 'tim.schouten218@example.com', phone: '+31610003303', dob: '1984-08-01' },
{ name: 'Sterre Kok', email: 'sterre.kok219@example.com', phone: '+31610003304', dob: '1991-10-29' },
{ name: 'Jelle Slinger', email: 'jelle.slinger220@example.com', phone: '+31610003305', dob: '1987-11-13' },

{ name: 'Frederik Sørensen', email: 'frederik.sorensen221@example.com', phone: '+45201206301', dob: '1983-04-24' },
{ name: 'Amalie Kristoffersen', email: 'amalie.kristoffersen222@example.com', phone: '+45201206302', dob: '1998-06-17' },
{ name: 'Villads Thorsen', email: 'villads.thorsen223@example.com', phone: '+45201206303', dob: '1990-01-11' },

{ name: 'Marius Ek', email: 'marius.ek224@example.com', phone: '+46700005301', dob: '1986-03-08' },
{ name: 'Lovisa Bergström', email: 'lovisa.bergstrom225@example.com', phone: '+46700005302', dob: '1994-02-20' },
{ name: 'Henrik Sten', email: 'henrik.sten226@example.com', phone: '+46700005303', dob: '1989-09-06' },

{ name: 'Sindre Aas', email: 'sindre.aas227@example.com', phone: '+47980005301', dob: '1993-11-22' },
{ name: 'Vilde Amundsen', email: 'vilde.amundsen228@example.com', phone: '+47980005302', dob: '1987-12-03' },
{ name: 'Jon Eide', email: 'jon.eide229@example.com', phone: '+47980005303', dob: '1981-07-15' },

{ name: 'Henri Niemelä', email: 'henri.niemela230@example.com', phone: '+35840100301', dob: '1989-09-28' },
{ name: 'Sanni Aaltonen', email: 'sanni.aaltonen231@example.com', phone: '+35840100302', dob: '1996-04-30' },
{ name: 'Jukka Ranta', email: 'jukka.ranta232@example.com', phone: '+35840100303', dob: '1982-05-07' },

{ name: 'Declan O\'Shea', email: 'declan.oshea233@example.com', phone: '+35385120301', dob: '1985-02-10' },
{ name: 'Aoife Cavanagh', email: 'aoife.cavanagh234@example.com', phone: '+35385120302', dob: '1993-09-19' },

{ name: 'François Lambert', email: 'francois.lambert235@example.com', phone: '+32470120301', dob: '1984-12-14' },
{ name: 'Sofie Devos', email: 'sofie.devos236@example.com', phone: '+32470120302', dob: '1991-08-25' },
{ name: 'Arnaud Willems', email: 'arnaud.willems237@example.com', phone: '+32470120303', dob: '1997-05-02' },

{ name: 'Simone Lombardi', email: 'simone.lombardi238@example.com', phone: '+39349110301', dob: '1988-01-13' },
{ name: 'Alessandra Sartori', email: 'alessandra.sartori239@example.com', phone: '+39349110302', dob: '1994-11-05' },
{ name: 'Daniele Colombo', email: 'daniele.colombo240@example.com', phone: '+39349110303', dob: '1986-10-22' },
{ name: 'Rosa De Angelis', email: 'rosa.deangelis241@example.com', phone: '+39349110304', dob: '1991-07-01' },

{ name: 'Tim Keller', email: 'tim.keller242@example.com', phone: '+41790002301', dob: '1983-08-09' },
{ name: 'Helena Brunner', email: 'helena.brunner243@example.com', phone: '+41790002302', dob: '1999-01-17' },

{ name: 'Matthias Gruber', email: 'matthias.gruber244@example.com', phone: '+43660002301', dob: '1984-05-14' },
{ name: 'Lisa Berger', email: 'lisa.berger245@example.com', phone: '+43660002302', dob: '1995-10-03' },

{ name: 'Noah Rangi', email: 'noah.rangi246@example.com', phone: '+64220000301', dob: '1993-01-22' },
{ name: 'Aroha Ngata', email: 'aroha.ngata247@example.com', phone: '+64220000302', dob: '1987-06-29' },

{ name: 'Elijah McCarthy', email: 'elijah.mccarthy248@example.com', phone: '+61452000301', dob: '1994-02-27' },
{ name: 'Sienna Clarke', email: 'sienna.clarke249@example.com', phone: '+61452000302', dob: '1996-08-14' },

{ name: 'Miguel Arellano', email: 'miguel.arellano250@example.com', phone: '+52551130301', dob: '1982-11-23' },
{ name: 'Elena Bautista', email: 'elena.bautista251@example.com', phone: '+52551130302', dob: '1998-01-04' },

{ name: 'Ramiro Díaz', email: 'ramiro.diaz252@example.com', phone: '+54911600301', dob: '1990-09-03' },
{ name: 'Florencia Núñez', email: 'florencia.nunez253@example.com', phone: '+54911600302', dob: '1985-10-31' },

{ name: 'Tomás Herrera', email: 'tomas.herrera254@example.com', phone: '+56988000301', dob: '1993-12-05' },
{ name: 'Luciana Toro', email: 'luciana.toro255@example.com', phone: '+56988000302', dob: '1986-03-14' },

{ name: 'Sipho Khumalo', email: 'sipho.khumalo256@example.com', phone: '+27821240301', dob: '1984-01-18' },
{ name: 'Zanele Mthembu', email: 'zanele.mthembu257@example.com', phone: '+27821240302', dob: '1996-07-24' },

{ name: 'Babatunde Adebayo', email: 'babatunde.adebayo258@example.com', phone: '+234803200301', dob: '1991-10-19' },
{ name: 'Chioma Obi', email: 'chioma.obi259@example.com', phone: '+234803200302', dob: '1993-09-11' },

{ name: 'Kamau Waweru', email: 'kamau.waweru260@example.com', phone: '+25471300301', dob: '1987-05-07' },
{ name: 'Mumbi Njeri', email: 'mumbi.njeri261@example.com', phone: '+25471300302', dob: '1999-03-28' },

{ name: 'Rashid Al Nuaimi', email: 'rashid.alnuaimi262@example.com', phone: '+97150130301', dob: '1983-02-16' },
{ name: 'Maryam Al Suwaidi', email: 'maryam.alsuwaidi263@example.com', phone: '+97150130302', dob: '1995-12-09' },

{ name: 'Sultan Al Qahtani', email: 'sultan.alqahtani264@example.com', phone: '+96650130301', dob: '1981-06-26' },
{ name: 'Huda Al Jaber', email: 'huda.aljaber265@example.com', phone: '+96650130302', dob: '1992-01-13' },

{ name: 'Eliav Mizrahi', email: 'eliav.mizrahi266@example.com', phone: '+97250130301', dob: '1988-08-27' },
{ name: 'Shira Ben Haim', email: 'shira.benhaim267@example.com', phone: '+97250130302', dob: '1996-04-30' },

{ name: 'Giorgos Makris', email: 'giorgos.makris268@example.com', phone: '+30694100301', dob: '1984-10-22' },
{ name: 'Katerina Laskari', email: 'katerina.laskari269@example.com', phone: '+30694100302', dob: '1993-07-16' },

{ name: 'Mihai Enache', email: 'mihai.enache270@example.com', phone: '+40723000301', dob: '1985-11-24' },
{ name: 'Raluca Ilie', email: 'raluca.ilie271@example.com', phone: '+40723000302', dob: '1999-09-12' },

{ name: 'Patrik Varga', email: 'patrik.varga272@example.com', phone: '+36301300301', dob: '1986-04-05' },
{ name: 'Boglárka Farkas', email: 'boglarka.farkas273@example.com', phone: '+36301300302', dob: '1994-08-01' },

{ name: 'Marek Grabowski', email: 'marek.grabowski274@example.com', phone: '+48501300301', dob: '1991-01-21' },
{ name: 'Zofia Majewska', email: 'zofia.majewska275@example.com', phone: '+48501300302', dob: '1995-06-09' },

{ name: 'Karel Havel', email: 'karel.havel276@example.com', phone: '+42060200301', dob: '1983-03-13' },
{ name: 'Vendula Bláhová', email: 'vendula.blahova277@example.com', phone: '+42060200302', dob: '1998-12-18' },

{ name: 'Marek Štefánik', email: 'marek.stefanik278@example.com', phone: '+42190200301', dob: '1987-10-30' },
{ name: 'Zuzana Kováčová', email: 'zuzana.kovacova279@example.com', phone: '+42190200302', dob: '1999-01-29' },

{ name: 'Stjepan Radić', email: 'stjepan.radic280@example.com', phone: '+38591600301', dob: '1982-08-21' },
{ name: 'Ivana Jurić', email: 'ivana.juric281@example.com', phone: '+38591600302', dob: '1994-04-28' },

{ name: 'Marko Begović', email: 'marko.begovic301@example.com', phone: '+38591600401', dob: '1987-02-11' },
{ name: 'Ana Marinković', email: 'ana.marinkovic302@example.com', phone: '+38591600402', dob: '1996-10-09' },

{ name: 'João Madeira', email: 'joao.madeira303@example.com', phone: '+35190000401', dob: '1984-12-17' },
{ name: 'Clara Antunes', email: 'clara.antunes304@example.com', phone: '+35190000402', dob: '1993-05-28' },
{ name: 'Rui Mendonça', email: 'rui.mendonca305@example.com', phone: '+35190000403', dob: '1989-08-14' },
{ name: 'Helena Sarmento', email: 'helena.sarmento306@example.com', phone: '+35190000404', dob: '1997-01-06' },

{ name: 'Luis Zamora', email: 'luis.zamora307@example.com', phone: '+34910001401', dob: '1983-03-27' },
{ name: 'Elisa Calderón', email: 'elisa.calderon308@example.com', phone: '+34910001402', dob: '1994-07-21' },
{ name: 'Miguel Rosales', email: 'miguel.rosales309@example.com', phone: '+34910001403', dob: '1990-06-04' },

{ name: 'Etienne Rochefort', email: 'etienne.rochefort310@example.com', phone: '+33170002401', dob: '1986-09-02' },
{ name: 'Solène Marchal', email: 'solene.marchal311@example.com', phone: '+33170002402', dob: '1998-11-22' },

{ name: 'Bram van Loon', email: 'bram.vanloon312@example.com', phone: '+31610003401', dob: '1987-05-05' },
{ name: 'Marit Beekman', email: 'marit.beekman313@example.com', phone: '+31610003402', dob: '1999-10-17' },

{ name: 'Søren Møller', email: 'soren.moller314@example.com', phone: '+45201206401', dob: '1983-08-28' },
{ name: 'Freja Lauritsen', email: 'freja.lauritsen315@example.com', phone: '+45201206402', dob: '1996-12-11' },

{ name: 'Vilgot Nyman', email: 'vilgot.nyman316@example.com', phone: '+46700005401', dob: '1988-01-24' },
{ name: 'Saga Blom', email: 'saga.blom317@example.com', phone: '+46700005402', dob: '1997-06-02' },

{ name: 'Eirik Knudsen', email: 'eirik.knudsen318@example.com', phone: '+47980005401', dob: '1984-04-13' },
{ name: 'Sigrid Berger', email: 'sigrid.berger319@example.com', phone: '+47980005402', dob: '1993-07-08' },

{ name: 'Veeti Koskela', email: 'veeti.koskela320@example.com', phone: '+35840100401', dob: '1985-03-30' },
{ name: 'Laura Niemi', email: 'laura.niemi321@example.com', phone: '+35840100402', dob: '1992-09-14' },

{ name: 'Brendan O\'Malley', email: 'brendan.omalley322@example.com', phone: '+35385120401', dob: '1986-11-25' },
{ name: 'Maeve Kelleher', email: 'maeve.kelleher323@example.com', phone: '+35385120402', dob: '1997-02-18' },

{ name: 'Laurent Vandenberghe', email: 'laurent.vandenberghe324@example.com', phone: '+32470120401', dob: '1989-07-12' },
{ name: 'Anke Janssens', email: 'anke.janssens325@example.com', phone: '+32470120402', dob: '1995-01-09' },

{ name: 'Nicola Moretti', email: 'nicola.moretti326@example.com', phone: '+39349110401', dob: '1982-06-21' },
{ name: 'Marta Silvestri', email: 'marta.silvestri327@example.com', phone: '+39349110402', dob: '1998-03-03' },

{ name: 'Silvan Huber', email: 'silvan.huber328@example.com', phone: '+41790002401', dob: '1987-08-29' },
{ name: 'Rita Amsler', email: 'rita.amsler329@example.com', phone: '+41790002402', dob: '1992-04-10' },

{ name: 'Tobias Steiner', email: 'tobias.steiner330@example.com', phone: '+43660002401', dob: '1986-11-02' },
{ name: 'Katharina Haas', email: 'katharina.haas331@example.com', phone: '+43660002402', dob: '1993-08-07' },

{ name: 'Ariki Tamihana', email: 'ariki.tamihana332@example.com', phone: '+64220000401', dob: '1985-02-14' },
{ name: 'Hana Pukaki', email: 'hana.pukaki333@example.com', phone: '+64220000402', dob: '1994-12-05' },

{ name: 'Declan Morrison', email: 'declan.morrison334@example.com', phone: '+61452000401', dob: '1988-05-22' },
{ name: 'Sophie Lancaster', email: 'sophie.lancaster335@example.com', phone: '+61452000402', dob: '1996-01-12' },

{ name: 'Javier Valle', email: 'javier.valle336@example.com', phone: '+52551130401', dob: '1983-04-01' },
{ name: 'Sofia Márquez', email: 'sofia.marquez337@example.com', phone: '+52551130402', dob: '1992-06-19' },

{ name: 'Gonzalo Herrera', email: 'gonzalo.herrera338@example.com', phone: '+54911600401', dob: '1989-10-23' },
{ name: 'Paula Cárdenas', email: 'paula.cardenas339@example.com', phone: '+54911600402', dob: '1997-09-06' },

{ name: 'Benjamín Oyarzún', email: 'benjamin.oyarzun340@example.com', phone: '+56988000401', dob: '1984-08-20' },
{ name: 'Antonia Salgado', email: 'antonia.salgado341@example.com', phone: '+56988000402', dob: '1995-03-29' },

{ name: 'Lunga Dube', email: 'lunga.dube342@example.com', phone: '+27821240401', dob: '1987-11-17' },
{ name: 'Portia Msimang', email: 'portia.msimang343@example.com', phone: '+27821240402', dob: '1998-02-08' },

{ name: 'Yusuf Balogun', email: 'yusuf.balogun344@example.com', phone: '+234803300401', dob: '1986-06-04' },
{ name: 'Ngozi Chukwu', email: 'ngozi.chukwu345@example.com', phone: '+234803300402', dob: '1993-09-12' },

{ name: 'Daniel Mwangi', email: 'daniel.mwangi346@example.com', phone: '+25471300401', dob: '1984-03-16' },
{ name: 'Aisha Wambui', email: 'aisha.wambui347@example.com', phone: '+25471300402', dob: '1999-07-27' },

{ name: 'Ahmed Al Mansoori', email: 'ahmed.almansoori348@example.com', phone: '+97150130401', dob: '1988-12-02' },
{ name: 'Fatima Al Amiri', email: 'fatima.alamiri349@example.com', phone: '+97150130402', dob: '1994-04-09' },

{ name: 'Nasser Al Mutairi', email: 'nasser.almutairi350@example.com', phone: '+96650130401', dob: '1985-08-30' },
{ name: 'Maha Al Fahad', email: 'maha.alfahad351@example.com', phone: '+96650130402', dob: '1990-01-25' },

{ name: 'Amit Shalev', email: 'amit.shalev352@example.com', phone: '+97250130401', dob: '1983-07-14' },
{ name: 'Yael Ben Zvi', email: 'yael.benzvi353@example.com', phone: '+97250130402', dob: '1996-11-20' },

{ name: 'Stefanos Kalogerakis', email: 'stefanos.kalogerakis354@example.com', phone: '+30694100401', dob: '1984-10-09' },
{ name: 'Maria Hatzi', email: 'maria.hatzi355@example.com', phone: '+30694100402', dob: '1993-05-16' },

{ name: 'Florin Badea', email: 'florin.badea356@example.com', phone: '+40723000401', dob: '1982-03-07' },
{ name: 'Ana Lupescu', email: 'ana.lupescu357@example.com', phone: '+40723000402', dob: '1996-06-22' },

{ name: 'Gergely Tóth', email: 'gergely.toth358@example.com', phone: '+36301300401', dob: '1986-01-19' },
{ name: 'Eszter Molnár', email: 'eszter.molnar359@example.com', phone: '+36301300402', dob: '1995-09-03' },

{ name: 'Igor Wojciechowski', email: 'igor.wojciechowski360@example.com', phone: '+48501300401', dob: '1989-02-27' },
{ name: 'Maria Sobczak', email: 'maria.sobczak361@example.com', phone: '+48501300402', dob: '1994-12-18' },

{ name: 'Ladislav Cerny', email: 'ladislav.cerny362@example.com', phone: '+42060200401', dob: '1983-04-11' },
{ name: 'Tereza Kucerova', email: 'tereza.kucerova363@example.com', phone: '+42060200402', dob: '1997-01-15' },

{ name: 'Jozef Novak', email: 'jozef.novak364@example.com', phone: '+42190200401', dob: '1986-08-28' },
{ name: 'Alena Urbanik', email: 'alena.urbanik365@example.com', phone: '+42190200402', dob: '1992-11-12' },

{ name: 'Branko Ostojic', email: 'branko.ostojic366@example.com', phone: '+38591600403', dob: '1984-07-06' },
{ name: 'Matea Vidović', email: 'matea.vidovic367@example.com', phone: '+38591600404', dob: '1995-02-26' },

{ name: 'Josip Kralj', email: 'josip.kralj401@example.com', phone: '+38591600501', dob: '1987-01-14' },
{ name: 'Ivona Perić', email: 'ivona.peric402@example.com', phone: '+38591600502', dob: '1994-09-22' },

{ name: 'Simão Andrade', email: 'simao.andrade403@example.com', phone: '+35190000501', dob: '1985-03-07' },
{ name: 'Cátia Louro', email: 'catia.louro404@example.com', phone: '+35190000502', dob: '1996-12-01' },
{ name: 'Mateus Barreto', email: 'mateus.barreto405@example.com', phone: '+35190000503', dob: '1991-04-18' },
{ name: 'Filipa Azevedo', email: 'filipa.azevedo406@example.com', phone: '+35190000504', dob: '1988-06-09' },
{ name: 'Vasco Monteiro', email: 'vasco.monteiro407@example.com', phone: '+35190000505', dob: '1993-10-05' },

{ name: 'Alejandro Burgos', email: 'alejandro.burgos408@example.com', phone: '+34910001501', dob: '1983-11-29' },
{ name: 'Marina Sevilla', email: 'marina.sevilla409@example.com', phone: '+34910001502', dob: '1998-08-14' },
{ name: 'Fernando Padilla', email: 'fernando.padilla410@example.com', phone: '+34910001503', dob: '1995-02-25' },

{ name: 'Romain Charpentier', email: 'romain.charpentier411@example.com', phone: '+33170002501', dob: '1986-10-08' },
{ name: 'Élise Carrière', email: 'elise.carriere412@example.com', phone: '+33170002502', dob: '1997-03-01' },

{ name: 'Jort van der Meer', email: 'jort.vandermeer413@example.com', phone: '+31610003501', dob: '1984-05-11' },
{ name: 'Tessa van den Bosch', email: 'tessa.vandenbosch414@example.com', phone: '+31610003502', dob: '1994-07-20' },
{ name: 'Niels Broekhuizen', email: 'niels.broekhuizen415@example.com', phone: '+31610003503', dob: '1988-01-09' },

{ name: 'Emil Schmidt', email: 'emil.schmidt416@example.com', phone: '+45201206501', dob: '1982-09-17' },
{ name: 'Linnea Rasmussen', email: 'linnea.rasmussen417@example.com', phone: '+45201206502', dob: '1995-02-13' },

{ name: 'Melvin Söderberg', email: 'melvin.soderberg418@example.com', phone: '+46700005501', dob: '1987-07-03' },
{ name: 'Ylva Hellström', email: 'ylva.hellstrom419@example.com', phone: '+46700005502', dob: '1999-11-27' },

{ name: 'Håkon Løvik', email: 'hakon.lovik420@example.com', phone: '+47980005501', dob: '1986-03-28' },
{ name: 'Ingrid Sæther', email: 'ingrid.saether421@example.com', phone: '+47980005502', dob: '1993-06-06' },

{ name: 'Aapo Saarinen', email: 'aapo.saarinen422@example.com', phone: '+35840100501', dob: '1988-12-14' },
{ name: 'Helena Virtanen', email: 'helena.virtanen423@example.com', phone: '+35840100502', dob: '1992-09-01' },

{ name: 'Shane McDonagh', email: 'shane.mcdonagh424@example.com', phone: '+35385120501', dob: '1985-04-07' },
{ name: 'Orla Ní Fhlannagáin', email: 'orla.fhlannagain425@example.com', phone: '+35385120502', dob: '1994-10-19' },

{ name: 'Kurt De Wilde', email: 'kurt.dewilde426@example.com', phone: '+32470120501', dob: '1982-02-22' },
{ name: 'Lien De Winter', email: 'lien.dewinter427@example.com', phone: '+32470120502', dob: '1997-08-16' },

{ name: 'Cesare Romano', email: 'cesare.romano428@example.com', phone: '+39349110501', dob: '1984-07-29' },
{ name: 'Paola Benedetti', email: 'paola.benedetti429@example.com', phone: '+39349110502', dob: '1991-11-05' },

{ name: 'Marc Steiner', email: 'marc.steiner430@example.com', phone: '+41790002501', dob: '1987-05-24' },
{ name: 'Simone Hugentobler', email: 'simone.hugentobler431@example.com', phone: '+41790002502', dob: '1996-03-13' },

{ name: 'Gerhard Walcher', email: 'gerhard.walcher432@example.com', phone: '+43660002501', dob: '1983-12-01' },
{ name: 'Verena Mahr', email: 'verena.mahr433@example.com', phone: '+43660002502', dob: '1995-06-02' },

{ name: 'Matiu Wharerau', email: 'matiu.wharerau434@example.com', phone: '+64220000501', dob: '1989-01-10' },
{ name: 'Kea Tainui', email: 'kea.tainui435@example.com', phone: '+64220000502', dob: '1993-10-07' },

{ name: 'Lachlan O\'Brien', email: 'lachlan.obrien436@example.com', phone: '+61452000501', dob: '1987-07-19' },
{ name: 'Harper McAllister', email: 'harper.mcallister437@example.com', phone: '+61452000502', dob: '1999-03-30' },

{ name: 'Esteban Carrillo', email: 'esteban.carrillo438@example.com', phone: '+52551130501', dob: '1984-04-09' },
{ name: 'Jimena Rosado', email: 'jimena.rosado439@example.com', phone: '+52551130502', dob: '1996-12-22' },

{ name: 'Franco Medina', email: 'franco.medina440@example.com', phone: '+54911600501', dob: '1983-02-26' },
{ name: 'Agustina Romero', email: 'agustina.romero441@example.com', phone: '+54911600502', dob: '1994-08-31' },

{ name: 'Renato Cáceres', email: 'renato.caceres442@example.com', phone: '+56988000501', dob: '1986-06-10' },
{ name: 'María Jesús Carvajal', email: 'mariajesus.carvajal443@example.com', phone: '+56988000502', dob: '1993-02-16' },

{ name: 'Siphesihle Ndlovu', email: 'siphesihle.ndlovu444@example.com', phone: '+27821240501', dob: '1982-03-08' },
{ name: 'Thandeka Shabangu', email: 'thandeka.shabangu445@example.com', phone: '+27821240502', dob: '1999-09-27' },

{ name: 'Oluwasegun Onasanya', email: 'oluwasegun.onasanya446@example.com', phone: '+234803400501', dob: '1984-12-21' },
{ name: 'Yetunde Alabi', email: 'yetunde.alabi447@example.com', phone: '+234803400502', dob: '1995-01-18' },

{ name: 'Joseph Kamotho', email: 'joseph.kamotho448@example.com', phone: '+25471300501', dob: '1987-06-23' },
{ name: 'Nafula Chepchumba', email: 'nafula.chepchumba449@example.com', phone: '+25471300502', dob: '1996-11-14' },

{ name: 'Humaid Al Falasi', email: 'humaid.alfalasi450@example.com', phone: '+97150130501', dob: '1983-01-07' },
{ name: 'Rajaa Al Habsi', email: 'rajaa.alhabsi451@example.com', phone: '+97150130502', dob: '1992-09-09' },

{ name: 'Fares Al Dossari', email: 'fares.aldossari452@example.com', phone: '+96650130501', dob: '1988-05-12' },
{ name: 'Noor Al Yahya', email: 'noor.alyahya453@example.com', phone: '+96650130502', dob: '1994-02-01' },

{ name: 'Barak Azulay', email: 'barak.azulay454@example.com', phone: '+97250130501', dob: '1982-08-03' },
{ name: 'Hadas Ben Lulu', email: 'hadas.benlulu455@example.com', phone: '+97250130502', dob: '1996-03-12' },

{ name: 'Alexandros Vlahos', email: 'alexandros.vlahos456@example.com', phone: '+30694100501', dob: '1989-10-15' },
{ name: 'Ifigeneia Markou', email: 'ifigeneia.markou457@example.com', phone: '+30694100502', dob: '1997-06-28' },

{ name: 'Radu Marinescu', email: 'radu.marinescu458@example.com', phone: '+40723000501', dob: '1984-04-26' },
{ name: 'Teodora Serban', email: 'teodora.serban459@example.com', phone: '+40723000502', dob: '1995-12-08' },

{ name: 'Kristóf Szabó', email: 'kristof.szabo460@example.com', phone: '+36301300501', dob: '1987-02-20' },
{ name: 'Lilla Vass', email: 'lilla.vass461@example.com', phone: '+36301300502', dob: '1993-10-04' },

{ name: 'Tomasz Krajewski', email: 'tomasz.krajewski462@example.com', phone: '+48501300501', dob: '1986-01-29' },
{ name: 'Kinga Szymańska', email: 'kinga.szymanska463@example.com', phone: '+48501300502', dob: '1999-07-13' },

{ name: 'Milan Dvořák', email: 'milan.dvorak464@example.com', phone: '+42060200501', dob: '1985-11-11' },
{ name: 'Lucie Kratochvílová', email: 'lucie.kratochvilova465@example.com', phone: '+42060200502', dob: '1992-08-06' },

{ name: 'Viktor Kmeť', email: 'viktor.kmet466@example.com', phone: '+42190200501', dob: '1988-03-19' },
{ name: 'Júlia Šimková', email: 'julia.simkova467@example.com', phone: '+42190200502', dob: '1996-04-27' },

{ name: 'Davor Kovačević', email: 'davor.kovacevic468@example.com', phone: '+38591600503', dob: '1983-07-01' },
{ name: 'Lea Krpan', email: 'lea.krpan469@example.com', phone: '+38591600504', dob: '1994-12-14' },

{ name: 'Vanja Petrović', email: 'vanja.petrovic470@example.com', phone: '+38591600505', dob: '1989-01-22' },
{ name: 'Sara Grgić', email: 'sara.grgic471@example.com', phone: '+38591600506', dob: '1996-05-03' },

{ name: 'Tiago Fragoso', email: 'tiago.fragoso472@example.com', phone: '+35190000506', dob: '1982-09-30' },
{ name: 'Margarida Esteves', email: 'margarida.esteves473@example.com', phone: '+35190000507', dob: '1991-04-11' },

{ name: 'Adrián del Campo', email: 'adrian.delcampo474@example.com', phone: '+34910001504', dob: '1986-08-16' },
{ name: 'Pilar Montoya', email: 'pilar.montoya475@example.com', phone: '+34910001505', dob: '1997-02-02' },

{ name: 'Édouard Lefrançois', email: 'edouard.lefrancois476@example.com', phone: '+33170002503', dob: '1985-06-20' },
{ name: 'Amélie Rochefort', email: 'amelie.rochefort477@example.com', phone: '+33170002504', dob: '1998-12-10' },

{ name: 'Koos van der Veen', email: 'koos.vanderveen478@example.com', phone: '+31610003504', dob: '1983-03-26' },
{ name: 'Mirte Koster', email: 'mirte.koster479@example.com', phone: '+31610003505', dob: '1992-09-30' },

{ name: 'Henrik Bengtsen', email: 'henrik.bengtsen480@example.com', phone: '+45201206503', dob: '1984-08-05' },
{ name: 'Astrid Knutsen', email: 'astrid.knutsen481@example.com', phone: '+45201206504', dob: '1997-11-01' },

{ name: 'Viggo Berglund', email: 'viggo.berglund482@example.com', phone: '+46700005503', dob: '1986-04-15' },
{ name: 'Ines Holmgren', email: 'ines.holmgren483@example.com', phone: '+46700005504', dob: '1994-08-22' },

{ name: 'Kristian Solheim', email: 'kristian.solheim484@example.com', phone: '+47980005503', dob: '1989-03-05' },
{ name: 'Maren Hetland', email: 'maren.hetland485@example.com', phone: '+47980005504', dob: '1996-10-18' },

{ name: 'Oskari Korpela', email: 'oskari.korpela486@example.com', phone: '+35840100503', dob: '1987-02-28' },
{ name: 'Anni Räsänen', email: 'anni.rasanen487@example.com', phone: '+35840100504', dob: '1995-03-16' },

{ name: 'Padraig Gallagher', email: 'padraig.gallagher488@example.com', phone: '+35385120503', dob: '1984-07-09' },
{ name: 'Éadaoin Quinn', email: 'eadaoin.quinn489@example.com', phone: '+35385120504', dob: '1999-06-01' },

{ name: 'Sébastien Maes', email: 'sebastien.maes490@example.com', phone: '+32470120503', dob: '1986-11-14' },
{ name: 'Elise Peeters', email: 'elise.peeters491@example.com', phone: '+32470120504', dob: '1996-01-30' },

{ name: 'Marco Bellini', email: 'marco.bellini492@example.com', phone: '+39349110503', dob: '1988-12-07' },
{ name: 'Chiara Giordano', email: 'chiara.giordano493@example.com', phone: '+39349110504', dob: '1993-02-28' },

{ name: 'Lorenz Walser', email: 'lorenz.walser494@example.com', phone: '+41790002503', dob: '1985-09-21' },
{ name: 'Alina Jordi', email: 'alina.jordi495@example.com', phone: '+41790002504', dob: '1997-07-13' },

{ name: 'Martin Auer', email: 'martin.auer496@example.com', phone: '+43660002503', dob: '1982-10-17' },
{ name: 'Eva Schindler', email: 'eva.schindler497@example.com', phone: '+43660002504', dob: '1996-05-08' },

{ name: 'Wiremu Parata', email: 'wiremu.parata498@example.com', phone: '+64220000503', dob: '1987-11-03' },
{ name: 'Maia Ropata', email: 'maia.ropata499@example.com', phone: '+64220000504', dob: '1995-04-15' },

{ name: 'Liam Hare', email: 'liam.ohare500@example.com', phone: '+61452000503', dob: '1989-06-20' },
{ name: 'Ava Briggs', email: 'ava.briggs501@example.com', phone: '+61452000504', dob: '1998-09-24' }


];

// Seed a single user: claim-start -> read OTP -> claim-verify
async function seedOneUser(u) {
  console.log(`\n=== Seeding user ${u.name} (${u.phone}) ===`);

  // 1) Call claim-start to create user + OTP
  const claimStartRes = await fetch(`${FUNCTIONS_URL}/claim-start`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify({
      name: u.name,
      email: u.email,
      phone: u.phone,
      dob: u.dob,
      consent: true,
      qrToken: 'SEEDING-TOKEN', // anything non-empty
    }),
  });

  const startData = await claimStartRes.json().catch(() => ({}));

  if (!claimStartRes.ok || !startData?.ok) {
    console.error('claim-start failed:', startData);
    return;
  }

  const challengeId = startData.challengeId;
  console.log('challengeId:', challengeId);

  // 2) Find OTP code in otp_requests using the challengeId
  const { data: otpRow, error: otpErr } = await supabase
    .from('otp_requests')
    .select('code')
    .eq('id', challengeId)
    .single();

  if (otpErr || !otpRow) {
    console.error('Failed to read OTP row:', otpErr || 'no row');
    return;
  }

  const otpCode = String(otpRow.code);
  console.log('OTP code from DB:', otpCode);

  // 3) Call claim-verify with the OTP to generate the voucher
  const claimVerifyRes = await fetch(`${FUNCTIONS_URL}/claim-verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify({
      qrToken: 'SEEDING-TOKEN',
      challengeId,
      otpCode,
    }),
  });

  const verifyData = await claimVerifyRes.json().catch(() => ({}));

  if (!claimVerifyRes.ok || !verifyData?.ok) {
    console.error('claim-verify failed:', verifyData);
    return;
  }

  console.log('Voucher created:', verifyData.voucherCode);
}

// Main loop
async function main() {
  for (const u of users) {
    try {
      await seedOneUser(u);
    } catch (err) {
      console.error('Error seeding user', u.phone, err);
    }
  }
  console.log('\nSeeding finished.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

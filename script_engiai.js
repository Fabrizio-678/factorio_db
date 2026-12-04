/* 
 * En este script está todo lo relacionado con las llamadas a la IA que responde preguntas de Factorio.
 * Esta responde en formato Markdown, por lo que es necesario pasarlo a formato HTML.
 * Por eso utilizo marked, la cual se trata de una librería de JavaScript para hacer este pasaje
 * Su renderizador que viene por defecto no era capaz de pasarlo de forma total ya que habían unos cuantos errores.
 * Por ello es que hice uno personalizado justo aquí abajo.
 */

// Con esto, marked tiene un renderizador predeterminado de formato Markdown a HTML
const customRender = {
    heading(token) { // En caso de ser una etiqueta heading...
        // Extrae el texto limpio corroborando el tipo de variable de token.
        // Si es un 'string' plano, entonces se guarda el token entero, por el contrario, se guarda el text de token.
        // Esto se hace porque en versiones antiguas se usaba directamente un string, mientras que en versiones más modernas, marked devuelve directamente un objeto (token).
        // (Esto sucederá en el resto de casos de la misma manera).
        const text = typeof token === 'string' ? token : (token.text || '');
        // Se extrae la profundidad del heading, es decir, si se trata de un h1, h2, h3, etc.
        const level = token.depth || 1;

        // Procesa formato en línea dentro de los títulos (ej: ### **Título**).
        // Esto hace que si hay negrita dentro de un título no se lo envuelva en una etiqueta <p>.
        const textoFormateado = marked.parseInline(text);

        // Diccionario que asigna clases de Bootstrap según la jerarquía del heading.
        const clases = {
            1: "h1 fs-2 fw-bold text-light fg-danger mt-4 mb-3 border-bottom pb-2 d-block",
            2: "h2 fs-3 fw-bold text-light color-orange mt-4 mb-3 d-block",
            3: "h3 fs-4 fw-semibold color-orange mt-4 mb-2 d-block", // Evita solapamiento con d-block
            4: "h4 fs-5 fw-semibold fg-warning mt-3 mb-2 d-block"
        };
        // Si la etiqueta resulta un h5 o h6 (que no se encuentran en el diccionario), le aplica directamente clases por defecto de un h5 para establecer un límite de jerarquía de headings
        const claseElegida = clases[level] || "h5 text-light fg-warning mt-2 mb-2 d-block";
        // Construye la etiqueta final y la devuelve
        return `<h${level} class="${claseElegida}">${textoFormateado}</h${level}>`
    },
    paragraph(token) { // En caso de ser un paragraph...
        // Se extrae el texto crudo directamente del token recibido.
        const text = typeof token === 'string' ? token : (token.text || '');
        // Convierte negritas (**), cursivas (*) o enlaces ([texto](url)) que se encuentren dentro de los párrafos.
        const textoFormateado = marked.parseInline(text);
        // Devuelve directamente la etiqueta construida del paragraph
        return `<p class="mb-3 text-light-50 lh-base d-block">${textoFormateado}</p>`;
    },
    list(token) { // En caso de ser una lista...
        // Detecta si es que dicha lista se trata de una ordenada (ol) o descordenada (ul)
        const tag = token.ordered ? "ol" : "ul";
        // Medida de seguridad para detectar en caso de que ya se reciba directamente el texto plano ya procesado.
        if (typeof token === 'string') {
            return `<${tag} class="mb-3 ps-4 text-light">${token}</${tag}>`;
        }

        // Procesa cada elemento de la lista (token.items) con map()
        const body = (token.items || []).map(item => {
            // Parsear el texto interno por si contiene **negritas**, *cursivas* o enlaces
            const textoItem = marked.parseInline(item.text || '');
            // Envuelve y devuelve cada ítem que encuentra dentro de una etiqueta <li>
            return `<li class="mb-1">${textoItem}</li>`;
        }).join(''); // Se unen con join() todos los <li> en un solo bloque de texto sin comas.

        // Devuelve a todos los <li> que se encontraron anteriormente para meterlos en la eqiqueta final de la lista (<ol> o <ul>).
        return `<${tag} class="mb-3 ps-4 text-light">${body}</${tag}>`;
    },
    image(item){ // En caso de ser una imagen...
        // Se obtiene la URL o href de la imagen, su texto emergente y el texto alternativo
        const href = item.href || item;
        const title = item.title || "";
        const text = item.text || "";
        // Devuelve la imagen ya armada en una etiqueta HTML y con clases de Bootstrap
        return `<img src="${href}" alt="${text}" title="${title}" class="img-fluid rounded my-3 d-block mx-auto shadow-sm">`;
    },
    hr() { // en caso de ser un hr...
        // Cuando el Markdown tiene '---', dibuja una línea divisoria sutil (<hr>).
        return `<hr class="my-4 border-secondary opacity-50">`;
    },
    blockquote(item) { // En caso de ser una cita textual...
        // Cuando el Markdown empieza con '>', crea un bloque de cita con borde azul a la izquierda.
        const text = item.text || item;
        return `<blockquote class="blockquote ps-3 border-start border-3 border-primary text-muted my-3">${marked.parseInline(text)}</blockquote>`;
    }
}

// Preguntas de si o no
const yesOrNoQuestions = [
    {
        pregunta: "¿Los hornos permiten fundir minerales para convertirlos en placas?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Factorio es un videojuego de construcción y gestión de fábricas?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Los paneles solares generan energía durante la noche?",
        respuesta: "No. Necesitan luz solar para producir electricidad."
    },
    {
        pregunta: "¿Los enemigos pueden evolucionar a medida que avanza la partida?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Las cintas transportadoras sirven para mover objetos automáticamente?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Se puede fabricar cualquier objeto sin utilizar recursos?",
        respuesta: "No. La fabricación requiere los ingredientes correspondientes."
    },
    {
        pregunta: "¿Los robots logísticos pueden transportar objetos entre cofres compatibles?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Los laboratorios producen automáticamente los paquetes de ciencia?",
        respuesta: "No. Los laboratorios consumen paquetes de ciencia para realizar investigaciones."
    },
    {
        pregunta: "¿Los trenes permiten transportar grandes cantidades de recursos?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Las cintas transportadoras necesitan combustible para funcionar?",
        respuesta: "No. Funcionan utilizando la energía de la fábrica cuando corresponde, sin consumir combustible propio."
    },
    {
        pregunta: "¿Los insertadores pueden recoger y colocar objetos?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Es posible investigar tecnologías sin utilizar paquetes de ciencia?",
        respuesta: "No. Las investigaciones requieren los paquetes de ciencia correspondientes."
    },
    {
        pregunta: "¿Las calderas pueden generar vapor utilizando agua y combustible?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Los acumuladores pueden almacenar energía eléctrica?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Los acumuladores generan electricidad por sí solos sin haber almacenado energía?",
        respuesta: "No. Almacenan energía previamente disponible y la entregan cuando se necesita."
    },
    {
        pregunta: "¿Los ensambladores fabrican objetos utilizando ingredientes?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Los mordedores y escupidores son enemigos que pueden atacar la fábrica?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Los hornos eléctricos necesitan carbón para funcionar?",
        respuesta: "No. Utilizan energía eléctrica."
    },
    {
        pregunta: "¿El petróleo crudo puede procesarse en una refinería?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Los robots de construcción pueden transportar objetos entre cofres logísticos para satisfacer solicitudes?",
        respuesta: "No. Esa función corresponde a los robots logísticos."
    },
    {
        pregunta: "¿Es posible lanzar un cohete para completar el objetivo clásico de Factorio?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Las torretas láser necesitan munición física para disparar?",
        respuesta: "No. Utilizan energía eléctrica."
    },
    {
        pregunta: "¿Los paquetes de ciencia se utilizan en los laboratorios para investigar?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Los módulos de productividad aumentan directamente la velocidad de una máquina?",
        respuesta: "No. Aumentan la productividad, pero reducen la velocidad de funcionamiento."
    },
    {
        pregunta: "¿Los semáforos ferroviarios ayudan a evitar colisiones entre trenes?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Los trenes pueden circular automáticamente sin tener una locomotora?",
        respuesta: "No. Necesitan al menos una locomotora para desplazarse."
    },
    {
        pregunta: "¿Los planos permiten guardar diseños de construcciones para reutilizarlos?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿La contaminación puede atraer la atención de los enemigos?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Los robots logísticos pueden construir estructuras utilizando planos?",
        respuesta: "No. Esa tarea corresponde a los robots de construcción."
    },
    {
        pregunta: "¿Los fluidos pueden transportarse mediante tuberías?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Los insertadores pueden recoger objetos que están fuera de su alcance?",
        respuesta: "No. Tienen un alcance de recogida y colocación limitado."
    },
    {
        pregunta: "¿Las máquinas necesitan energía para funcionar?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Se puede investigar una tecnología que todavía no está desbloqueada sin cumplir sus requisitos?",
        respuesta: "No. Primero deben cumplirse sus requisitos de investigación."
    },
    {
        pregunta: "¿Los módulos permiten modificar características de producción de las máquinas?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Los paneles solares producen energía durante toda la noche?",
        respuesta: "No. Su producción depende de la luz solar."
    },
    {
        pregunta: "¿Las balizas transmiten los efectos de los módulos a máquinas cercanas?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Las torretas pueden utilizarse para defender la base?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Los hornos pueden transformar placas de hierro en minerales de hierro?",
        respuesta: "No. La fundición transforma minerales en placas, no al revés."
    },
    {
        pregunta: "¿El agua puede transportarse mediante tuberías?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Los taladros mineros pueden extraer recursos de cualquier superficie del mapa?",
        respuesta: "No. Necesitan estar colocados sobre un yacimiento compatible."
    },
    {
        pregunta: "¿El hierro y el cobre son recursos minerales básicos?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Los ensambladores pueden fabricar objetos sin recibir los ingredientes necesarios?",
        respuesta: "No. Necesitan disponer de los ingredientes de su receta."
    },
    {
        pregunta: "¿Es posible investigar tecnologías para desbloquear nuevas máquinas y mejoras?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Los módulos de velocidad aumentan la velocidad de producción de las máquinas?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Los trenes pueden ignorar las señales ferroviarias sin consecuencias?",
        respuesta: "No. Las señales regulan la circulación y permiten evitar conflictos entre trenes."
    },
    {
        pregunta: "¿Los robots de construcción pueden ayudar a construir estructuras mediante planos?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿La contaminación desaparece inmediatamente cuando se detienen todas las máquinas contaminantes?",
        respuesta: "No. La contaminación acumulada puede permanecer y dispersarse durante un tiempo."
    },
    {
        pregunta: "¿El objetivo principal del juego es construir y automatizar una fábrica?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿Los módulos de eficiencia pueden reducir el consumo eléctrico de las máquinas?",
        respuesta: "Sí."
    },
    {
        pregunta: "¿En Factorio se puede automatizar prácticamente toda la producción de objetos?",
        respuesta: "Sí."
    }
];

// Preguntas de multiple choice
const multipleChoiceQuestions = [
    {
        pregunta: "¿Qué máquina se utiliza para extraer minerales del suelo?",
        opciones: ["Horno", "Taladro minero", "Ensamblador", "Laboratorio"],
        respuesta: "Taladro minero"
    },
    {
        pregunta: "¿Qué recurso se obtiene al fundir mineral de hierro?",
        opciones: ["Cobre", "Acero", "Plástico", "Placas de hierro"],
        respuesta: "Placas de hierro"
    },
    {
        pregunta: "¿Qué estructura permite investigar nuevas tecnologías?",
        opciones: ["Laboratorio", "Refinería", "Caldera", "Cofre"],
        respuesta: "Laboratorio"
    },
    {
        pregunta: "¿Qué elemento transporta objetos automáticamente por la fábrica?",
        opciones: ["Inserter", "Cable", "Cinta transportadora", "Tubería"],
        respuesta: "Cinta transportadora"
    },
    {
        pregunta: "¿Qué combustible utiliza una caldera para producir vapor?",
        opciones: ["Agua", "Mineral", "Plástico", "Carbón"],
        respuesta: "Carbón"
    },
    {
        pregunta: "¿Qué máquina permite fabricar objetos automáticamente?",
        opciones: ["Ensamblador", "Acumulador", "Radar", "Torreta"],
        respuesta: "Ensamblador"
    },
    {
        pregunta: "¿Qué recurso se utiliza para fabricar cables eléctricos?",
        opciones: ["Hierro", "Cobre", "Piedra", "Carbón"],
        respuesta: "Cobre"
    },
    {
        pregunta: "¿Qué estructura almacena energía eléctrica?",
        opciones: ["Caldera", "Generador", "Acumulador", "Horno"],
        respuesta: "Acumulador"
    },
    {
        pregunta: "¿Qué tipo de robot construye estructuras mediante planos?",
        opciones: ["Logístico", "Médico", "Explorador", "Construcción"],
        respuesta: "Construcción"
    },
    {
        pregunta: "¿Qué recurso se procesa en una refinería de petróleo?",
        opciones: ["Petróleo crudo", "Mineral de hierro", "Agua", "Carbón"],
        respuesta: "Petróleo crudo"
    },
    {
        pregunta: "¿Qué elemento permite modificar el rendimiento de las máquinas?",
        opciones: ["Semáforo", "Módulo", "Inserter", "Cofre"],
        respuesta: "Módulo"
    },
    {
        pregunta: "¿Qué enemigos atacan las instalaciones del jugador?",
        opciones: ["Trenes", "Robots", "Mordedores", "Insertores"],
        respuesta: "Mordedores"
    },
    {
        pregunta: "¿Qué estructura genera electricidad utilizando la luz solar?",
        opciones: ["Panel solar", "Caldera", "Horno", "Refinería"],
        respuesta: "Panel solar"
    },
    {
        pregunta: "¿Qué elemento regula el tránsito de los trenes?",
        opciones: ["Baliza", "Inserter", "Cofre", "Semáforo ferroviario"],
        respuesta: "Semáforo ferroviario"
    },
    {
        pregunta: "¿Qué objeto permite guardar diseños de construcciones?",
        opciones: ["Mapa", "Plano", "Radar", "Módulo"],
        respuesta: "Plano"
    },
    {
        pregunta: "¿Qué material se utiliza para fabricar placas de cobre?",
        opciones: ["Carbón", "Piedra", "Mineral de cobre", "Petróleo"],
        respuesta: "Mineral de cobre"
    },
    {
        pregunta: "¿Qué instalación consume paquetes de ciencia para investigar?",
        opciones: ["Laboratorio", "Taladro", "Horno", "Caldera"],
        respuesta: "Laboratorio"
    },
    {
        pregunta: "¿Qué elemento permite transportar líquidos?",
        opciones: ["Cinta", "Inserter", "Vagón", "Tubería"],
        respuesta: "Tubería"
    },
    {
        pregunta: "¿Qué unidad permite transportar grandes cantidades de recursos por ferrocarril?",
        opciones: ["Locomotora", "Vagón de carga", "Robot", "Acumulador"],
        respuesta: "Vagón de carga"
    },
    {
        pregunta: "¿Qué genera la actividad industrial y puede atraer enemigos?",
        opciones: ["Electricidad", "Vapor", "Contaminación", "Ciencia"],
        respuesta: "Contaminación"
    },
    {
        pregunta: "¿Qué estructura permite defender la fábrica automáticamente?",
        opciones: ["Torreta", "Laboratorio", "Ensamblador", "Radar"],
        respuesta: "Torreta"
    },
    {
        pregunta: "¿Qué máquina convierte el mineral en placas metálicas?",
        opciones: ["Refinería", "Ensamblador", "Laboratorio", "Horno"],
        respuesta: "Horno"
    },
    {
        pregunta: "¿Qué tipo de robot transporta objetos entre cofres logísticos?",
        opciones: ["Construcción", "Logístico", "Militar", "Explorador"],
        respuesta: "Logístico"
    },
    {
        pregunta: "¿Qué estructura permite transmitir efectos de módulos a máquinas cercanas?",
        opciones: ["Acumulador", "Radar", "Baliza", "Semáforo"],
        respuesta: "Baliza"
    },
    {
        pregunta: "¿Qué vehículo permite transportar al jugador y desplazarse por el mapa?",
        opciones: ["Automóvil", "Vagón", "Inserter", "Caldera"],
        respuesta: "Automóvil"
    },
    {
        pregunta: "¿Qué tecnología permite transportar objetos sin utilizar cintas?",
        opciones: ["Fundición", "Robots logísticos", "Energía solar", "Ferrocarril"],
        respuesta: "Robots logísticos"
    },
    {
        pregunta: "¿Qué estructura permite detectar y revelar zonas del mapa?",
        opciones: ["Horno", "Torreta", "Radar", "Cofre"],
        respuesta: "Radar"
    },
    {
        pregunta: "¿Qué recurso se utiliza para fabricar circuitos electrónicos básicos?",
        opciones: ["Piedra", "Agua", "Carbón", "Placas de cobre"],
        respuesta: "Placas de cobre"
    },
    {
        pregunta: "¿Qué máquina produce vapor para alimentar generadores?",
        opciones: ["Caldera", "Acumulador", "Ensamblador", "Taladro"],
        respuesta: "Caldera"
    },
    {
        pregunta: "¿Cuál es el objetivo clásico de progresión de Factorio?",
        opciones: ["Construir un tren", "Derrotar a todos los enemigos", "Lanzar un cohete", "Fabricar un Spidertron"],
        respuesta: "Lanzar un cohete"
    }
];

// Aplicar el render personalizado a Marked para que ignore su renderizador predeterminado
marked.use({ renderer: customRender });

// Función para enviar mensaje a EngiAI
async function sendMessage(){
    // Constantes para guardar el input donde el usuario le escribe a la IA, el contenedor de los mensajes y el texto del usuario.
    const inputUser = document.getElementById("user-input");
    const chatBot = document.getElementById("bot-chat");
    const text = inputUser.value.trim();

    // Si no hay texto, entonces se cancela el envío del mensaje porque no hay nada que mandar
    if (!text) return;

    // Se crea un contenedor adentro del chat para mostrar el mensaje del usuario y se borra completamente el input
    chatBot.innerHTML += `<div class="rounded-8 bg-2 w-fit ms-auto p-4">${text}</div>`;
    inputUser.value = "";

    // Ahora se crea un contenedor donde van unos indicadores de pensamiento (que la IA está pensando) y se generan 3 con el for más abajo.
    // Todo esto se hace con clases de Bootstrap.
    chatBot.innerHTML += `<div id="container-spinners"></div>`;
    const spinnerContainer = document.getElementById('container-spinners');

    for (let i = 0; i <= 2; i++) {
        let spinner = `<div id="spinner${i}" class="spinner-grow me-1" role="status"></div>`;
        spinner.innerHTML = `<span class="visually-hidden">Loading…</span>`;
        spinnerContainer.innerHTML += spinner;
        document.getElementById(`spinner${i}`).style.animationDelay = `${i * 150}ms`;
    }

    try{
        // Se hace un fetch para enviar el mensaje del usuario hacia un backend python que gestiona las peticiones.
        // Se realiza un POST y se colocan headers para indicarle de que el mensaje está en formato JSON.
        const respuesta = await fetch("http://127.0.0.1:5001/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json"}, //, "ngrok-skip-browser-warning": "true" },
            body: JSON.stringify({ message: text })
        });

        // Se guarda la data recibida de la respuesta en formato Markdown
        const data = await respuesta.text();
        
        // Se parsea la respuesta de Markdown a HTML y se muestra la respuesta en el chat
        const htmlRespuesta = marked.parse(data);
        chatBot.innerHTML += `<div class="w-100 p-4">${htmlRespuesta}</div>`;

        // Auto-scroll
        chatBot.scrollTop = chatBot.scrollHeight;
    } catch (error) { // Si hay error, entonces se muestra un mensaje en el chat de que no se pudo conectar con EngiAI y se imprime un mensaje de error en consola
        chatBot.innerHTML += `<div class="w-100 p-4">Error al conectar con EngiAI.</div>`;
        console.error(`Error exacto de conexión: ${error}`);
    }

    // Se selecciona el contenedor de los indicadores de pensamiento y se quitan una vez que EngiAI haya respondido
    document.querySelectorAll('div.spinner-grow.me-1').forEach((e) => {e.remove()});
    document.querySelector('div#container-spinners').remove();
}

/* 
 * ATENCIÓN - Una cosa importante a tener en cuenta es que las funciones makeYesOrNoQuestion() y makeMultipleChoiceQuestion()
 * son casi idénticas y usan el propio chat del bot aunque sin nada dentro para mostrar preguntas.
 */

// Función que se encarga de hacer preguntas de si o no
function makeYesOrNoQuestion(){
    const botChat = document.getElementById('bot-chat');
    
    // Se limpia el chat
    botChat.innerHTML = "";
    // Se pregunta de si el botón de #yesOrNoQuestions fue activado por el usuario o no
    if (document.getElementById('yesOrNoQuestions').classList.contains('active')) { // En caso de que haya sido activado...
        // Se crea un número aleatorio de entre 49 y 0 para preguntar una de las preguntas de yesOrNoQuestions de forma aleatoria
        let questionNumber = Math.floor(Math.random() * (49 - 0 + 1)) + 0;
        botChat.innerHTML = `<div class="w-100 p-4">
        <p class="fs-xl">${yesOrNoQuestions[questionNumber].pregunta}</p>
        <div class="w-100 mt-8">
            <button id="yes" type="button" class="btn answer-btn fs-md">Sí</button>
            <button id="no" type="button" class="btn answer-btn fs-md">No</button>
        </div>
        </div>`;

        // Se seleccionan todos los botones de respuesta con un forEach y se les agrega un evento de escucha de clicks que corrobora si la respuesta del usuario era correcta o no.
        botChat.querySelectorAll('.answer-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                if (e.target.classList.contains('answer-btn')) {
                    if (e.target.textContent.trim() === yesOrNoQuestions[questionNumber].respuesta.slice(0, 2)) {
                        botChat.querySelector('div').innerHTML += `<h4 class="fg-success mt-12 fs-xl mb-5">¡Correcto!</h4>
                        <button type="button" class="btn" onclick="makeYesOrNoQuestion()">Siguiente pregunta</button>`
                    } else {
                        botChat.querySelector('div').innerHTML += `<h4 class="fg-danger mt-12 fs-xl mb-5">¡Incorrecto!</h4>
                        <p class="mb-6">La respuesta correcta era ${yesOrNoQuestions[questionNumber].respuesta}</p>
                        <button type="button" class="btn" onclick="makeYesOrNoQuestion()">Vuelve a intentarlo</button>`
                    }
                    botChat.querySelectorAll('.answer-btn').forEach(btn => btn.disabled = true);
                }
            })
        });
    }
}

// Función que se encarga de hacer preguntas de multiple choice
function makeMultipleChoiceQuestion(){
    const botChat = document.getElementById('bot-chat');

    // Se limpia el chat
    botChat.innerHTML = "";
    // Se pregunta de si el botón de #yesOrNoQuestions fue activado por el usuario o no
    if (document.getElementById('multipleChoice').classList.contains('active')) { // En caso de que haya sido activado...
        // Se crea un número aleatorio de entre 49 y 0 para preguntar una de las preguntas de yesOrNoQuestions de forma aleatoria
        let questionNumber = Math.floor(Math.random() * (29 - 0 + 1)) + 0;
        botChat.innerHTML = `<div class="w-100 p-4">
        <p class="fs-xl">${multipleChoiceQuestions[questionNumber].pregunta}</p>
        <div class="w-100 mt-8">
            <button type="button" class="btn answer-btn fs-md">${multipleChoiceQuestions[questionNumber].opciones[0]}</button>
            <button type="button" class="btn answer-btn fs-md">${multipleChoiceQuestions[questionNumber].opciones[1]}</button>
            <button type="button" class="btn answer-btn fs-md">${multipleChoiceQuestions[questionNumber].opciones[2]}</button>
            <button type="button" class="btn answer-btn fs-md">${multipleChoiceQuestions[questionNumber].opciones[3]}</button>
        </div>
        </div>`;

        // Se seleccionan todos los botones de respuesta con un forEach y se les agrega un evento de escucha de clicks que corrobora si la respuesta del usuario era correcta o no.
        botChat.querySelectorAll('.answer-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                if (e.target.classList.contains('answer-btn')) {
                    if (e.target.textContent.trim() === multipleChoiceQuestions[questionNumber].respuesta) {
                        botChat.querySelector('div').innerHTML += `<h4 class="fg-success mt-12 fs-xl mb-5">¡Correcto!</h4>
                        <button type="button" class="btn" onclick="makeMultipleChoiceQuestion()">Siguiente pregunta</button>`;
                    } else {
                        botChat.querySelector('div').innerHTML += `<h4 class="fg-danger mt-12 fs-xl mb-5">¡Incorrecto!</h4>
                        <p class="mb-6">La respuesta correcta era ${multipleChoiceQuestions[questionNumber].respuesta}</p>
                        <button type="button" class="btn" onclick="makeMultipleChoiceQuestion()">Vuelve a intentarlo</button>`;
                    }
                    botChat.querySelectorAll('.answer-btn').forEach(btn => btn.disabled = true);
                }
            });
        });
    }
}

// Detección de tecla 'Enter' en el input del usuario para escribirle a EngiAI
document.getElementById("user-input").addEventListener('keydown', (event) => {
    if (event.key === 'Enter'){
        sendMessage();
    }
});

// Se le coloca como alternativa para enviar el mensaje del usuario un evento de escucha a un botón de 'Enviar'.
document.getElementById("button-send").addEventListener('click', sendMessage);

// Estos dos eventos se encargan de leer los clicks del usuario en la activación y desactivación del menú Drawer.
document.querySelector('[aria-label="Close EngiAI Menu"]').addEventListener('click', () => {
    document.getElementById('drawerAI').close();
});

document.querySelector('[aria-label="Open EngiAI Menu"]').addEventListener('click', () => {
    document.getElementById('drawerAI').showModal();
});

// Se añade un evento de escucha de clicks para saber qué seleccionó el usuario dentro del menú Drawer para actuar frente a ello
document.querySelector("div.nav.nav-pills.navbar-nav").addEventListener('click', (e) => {
    if (!e.target.classList.contains('active')){
        e.target.classList.add('active');
        switch (e.target.id) {
            case "normalConversation": // En caso de que fue el botón de una conversación normal para hablar con EngiAI...
                document.getElementById('yesOrNoQuestions').classList.remove('active');
                document.getElementById('multipleChoice').classList.remove('active');
                document.getElementById("user-input").disabled = false;
                document.getElementById('bot-chat').innerHTML = "";
                break;
            case "yesOrNoQuestions": // En caso de que fue el botón de preguntas de si o no...
                document.getElementById('normalConversation').classList.remove('active');
                document.getElementById('multipleChoice').classList.remove('active');
                document.getElementById("user-input").disabled = true;
                makeYesOrNoQuestion();
                break;
            case "multipleChoice": // En caso de que fue el botón de preguntas de tipo multiple choice (4 opciones)...
                document.getElementById('normalConversation').classList.remove('active');
                document.getElementById('yesOrNoQuestions').classList.remove('active');
                document.getElementById("user-input").disabled = true;
                makeMultipleChoiceQuestion();
                break;
        }
    }
});
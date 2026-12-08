from functools import wraps
from urllib.parse import urlparse
import os
import psycopg2
from flask import Flask, render_template, request, redirect, url_for, session

# Inicializar la aplicación Flask
app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "dulce-sabor-clave-secreta")


def obtener_conexion():
    database_url = os.environ.get("DATABASE_URL", "").strip()

    if database_url:
        parsed = urlparse(database_url)
        if parsed.password:
            kwargs = {}
            if parsed.hostname and parsed.hostname not in ("localhost", "127.0.0.1"):
                kwargs["sslmode"] = "require"
            return psycopg2.connect(database_url, **kwargs)
        print("Aviso: DATABASE_URL no incluye contraseña; usando conexión local de respaldo.")

    return psycopg2.connect(
        dbname="dulcesabor",    #nombre de la base de datos
        user="postgres",         
        password="123456",      #aqui viene la contraseña que se puso al instalar postgres, en mi caso es ese
        host="localhost",
        port="5432"
    )


def es_admin_total():
    return (
        session.get("rol") == "ADMINISTRADOR"
        and session.get("nivel_acceso") == "Total"
    )


def solo_admin(f):
    @wraps(f)
    def decorador(*args, **kwargs):
        if not es_admin_total():
            return redirect(url_for("login_admin", next=request.path))
        return f(*args, **kwargs)
    return decorador


# ─── ACCESO ADMINISTRADOR (SOLO NIVEL 'Total') ───
@app.route("/login-admin", methods=["GET", "POST"])
def login_admin():
    error = None
    siguiente = request.args.get("next") or request.form.get("next") or url_for("ventas")

    if request.method == "POST":
        usuario_ingresado = request.form.get("usuario", "").strip()
        clave_ingresada = request.form.get("contrasena", "")
        origen = request.form.get("origen") or siguiente

        try:
            conexion = obtener_conexion()
            cursor = conexion.cursor()
            cursor.execute("""
                SELECT u.id_usuario, u.nombre, u.usuario, u.rol, a.nivel_acceso
                FROM usuario u
                INNER JOIN administrador a ON u.id_usuario = a.id_usuario
                WHERE u.usuario = %s
                  AND u.contrasena = %s
                  AND u.estado = 'A'
                  AND u.rol = 'ADMINISTRADOR'
                  AND a.nivel_acceso = 'Total'
            """, (usuario_ingresado, clave_ingresada))
            admin = cursor.fetchone()
            cursor.close()
            conexion.close()

            if admin:
                session["id_usuario"] = admin[0]
                session["nombre_admin"] = admin[1]
                session["usuario"] = admin[2]
                session["rol"] = admin[3]
                session["nivel_acceso"] = admin[4]
                return redirect(siguiente)
            else:
                error = "Usuario o contraseña incorrectos, o el usuario no tiene acceso Total."
        except Exception as e:
            print(f"Error en login_admin: {e}")
            error = "Error al verificar las credenciales en la base de datos."

        # Si venía de un modal/popover y falló, regresamos con ?login_error=1
        if request.form.get("desde_popover") == "1":
            sep = "&" if "?" in origen else "?"
            return redirect(f"{origen}{sep}login_error=1")

    return render_template("login_admin.html", error=error, next=siguiente)


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("home"))


# ─── RUTAS PÚBLICAS (INVITADO / PERSONA NATURAL) ───
@app.route("/")
def home():
    titulo = "Proyecto Análisis y Diseño de Sistemas"
    return render_template("index.html", titulo=titulo)


@app.route("/menu.html")
def menu():
    conexion = obtener_conexion()
    cursor = conexion.cursor()
    cursor.execute("""
        SELECT p.id_producto, p.nombre, p.precio_venta, p.stock_actual, c.nombre AS categoria
        FROM PRODUCTO p
        INNER JOIN CATEGORIA c ON p.id_categoria = c.id_categoria
        WHERE p.estado = 'A'
    """)
    productos = cursor.fetchall()
    cursor.close()
    conexion.close()

    return render_template("menu.html", productos=productos)

@app.route("/informe.html")
def informe():
    return render_template("informe.html", titulo="Informe")


@app.route("/marco-teorico")
@app.route("/marco_teorico.html")
def marco_teorico():
    return render_template("marco_teorico.html", titulo="Marco Teórico")


@app.route("/analisis-estructurado")
@app.route("/analisis_estructurado.html")
def analisis_estructurado():
    return render_template("analisis_estructurado.html", titulo="Análisis Estructurado")


@app.route("/orientado-objetos")
@app.route("/orientado_objetos.html")
def orientado_objetos():
    return render_template("orientado_objetos.html", titulo="Orientado a Objetos")


@app.route("/video")
@app.route("/video.html")
def video():
    return render_template("video.html", titulo="Video Tutorial")


@app.route("/contactos", methods=["GET", "POST"])
@app.route("/contactos.html", methods=["GET", "POST"])
def contactos():
    enviado = False
    if request.method == "POST":
        # Aquí puedes procesar o guardar el mensaje en el futuro si lo deseas
        enviado = True
    return render_template("contactos.html", titulo="Contactos", enviado=enviado)

# ─── RUTAS PROTEGIDAS (SOLO ADMINISTRADOR CON ACCESO 'Total') ───
@app.route("/ventas.html")
@solo_admin
def ventas():
    try:
        conexion = obtener_conexion()
        cursor = conexion.cursor()

        cursor.execute("""
            SELECT v.id_venta, v.fecha, v.total, v.metodo_pago, c.nombre AS cliente, u.nombre AS cajero
            FROM VENTA v
            INNER JOIN CLIENTE c ON v.id_cliente = c.id_cliente
            INNER JOIN USUARIO u ON v.id_usuario = u.id_usuario
            ORDER BY v.id_venta DESC
        """)
        ventas_raw = cursor.fetchall()

        cursor.execute("""
            SELECT dv.id_venta, p.nombre AS producto, dv.cantidad, dv.precio_unitario, dv.subtotal
            FROM DETALLE_VENTA dv
            INNER JOIN PRODUCTO p ON dv.id_producto = p.id_producto
        """)
        detalles_raw = cursor.fetchall()

        cursor.close()
        conexion.close()

        ventas_lista = []
        for v in ventas_raw:
            id_v = v[0]
            detalles_venta = [d for d in detalles_raw if d[0] == id_v]
            ventas_lista.append({
                "id_venta": v[0],
                "fecha": v[1],
                "total": v[2],
                "metodo_pago": v[3],
                "cliente": v[4],
                "cajero": v[5],
                "detalles": detalles_venta
            })

    except Exception as e:
        print(f"Error al obtener ventas: {e}")
        ventas_lista = []

    return render_template("ventas.html", ventas=ventas_lista)


@app.route("/compras.html")
@solo_admin
def compras():
    try:
        conexion = obtener_conexion()
        cursor = conexion.cursor()

        cursor.execute("""
            SELECT c.id_compra, c.fecha, c.total, pr.razon_social AS proveedor, u.nombre AS registrado_por
            FROM COMPRA c
            INNER JOIN PROVEEDOR pr ON c.id_proveedor = pr.id_proveedor
            INNER JOIN USUARIO u ON c.id_usuario = u.id_usuario
            ORDER BY c.id_compra DESC
        """)
        compras_raw = cursor.fetchall()

        cursor.execute("""
            SELECT dc.id_compra, p.nombre AS producto, dc.cantidad, dc.precio_unitario, dc.subtotal
            FROM DETALLE_COMPRA dc
            INNER JOIN PRODUCTO p ON dc.id_producto = p.id_producto
        """)
        detalles_raw = cursor.fetchall()

        cursor.close()
        conexion.close()

        compras_lista = []
        for c in compras_raw:
            id_c = c[0]
            detalles_compra = [d for d in detalles_raw if d[0] == id_c]
            compras_lista.append({
                "id_compra": c[0],
                "fecha": c[1],
                "total": c[2],
                "proveedor": c[3],
                "registrado_por": c[4],
                "detalles": detalles_compra
            })

    except Exception as e:
        print(f"Error al obtener compras: {e}")
        compras_lista = []

    return render_template("compras.html", compras=compras_lista)


@app.route("/movimientos.html", methods=["GET", "POST"])
@solo_admin
def movimientos():
    conexion = obtener_conexion()
    cursor = conexion.cursor()

    if request.method == "POST":
        try:
            id_producto = int(request.form["id_producto"])
            cantidad_sumar = int(request.form["cantidad"])
            motivo = request.form.get("referencia", "Reabastecimiento manual desde Web")
            id_usuario = session.get("id_usuario", 4)

            if cantidad_sumar > 0:
                cursor.execute("""
                    UPDATE PRODUCTO
                    SET stock_actual = stock_actual + %s
                    WHERE id_producto = %s
                """, (cantidad_sumar, id_producto))

                cursor.execute("""
                    INSERT INTO MOVIMIENTO_INVENTARIO (tipo, cantidad, fecha, referencia, id_producto, id_usuario)
                    VALUES ('ENTRADA', %s, NOW(), %s, %s, %s)
                """, (cantidad_sumar, motivo, id_producto, id_usuario))

                conexion.commit()

        except Exception as e:
            conexion.rollback()
            print(f"Error al reabastecer stock: {e}")
        finally:
            cursor.close()
            conexion.close()

        return redirect(url_for("movimientos"))

    try:
        cursor.execute("SELECT id_producto, nombre, stock_actual FROM PRODUCTO WHERE estado = 'A' ORDER BY nombre")
        productos_select = cursor.fetchall()

        cursor.execute("""
            SELECT m.id_movimiento, m.tipo, m.cantidad, m.fecha, m.referencia,
                   p.nombre AS producto, u.nombre AS usuario
            FROM MOVIMIENTO_INVENTARIO m
            INNER JOIN PRODUCTO p ON m.id_producto = p.id_producto
            INNER JOIN USUARIO u ON m.id_usuario = u.id_usuario
            ORDER BY m.id_movimiento DESC
        """)
        movimientos_raw = cursor.fetchall()

        movimientos_lista = []
        for m in movimientos_raw:
            movimientos_lista.append({
                "id_movimiento": m[0],
                "tipo": m[1],
                "cantidad": m[2],
                "fecha": m[3],
                "referencia": m[4],
                "producto": m[5],
                "usuario": m[6]
            })

    except Exception as e:
        print(f"Error al obtener movimientos: {e}")
        productos_select = []
        movimientos_lista = []
    finally:
        cursor.close()
        conexion.close()

    return render_template("movimientos.html", movimientos=movimientos_lista, productos_select=productos_select)


@app.route("/clientes.html")
@solo_admin
def clientes():
    try:
        conexion = obtener_conexion()
        cursor = conexion.cursor()
        cursor.execute("SELECT id_cliente, nombre, telefono, documento FROM CLIENTE ORDER BY id_cliente")
        clientes_raw = cursor.fetchall()
        cursor.close()
        conexion.close()

        clientes_lista = []
        for c in clientes_raw:
            clientes_lista.append({
                "id_cliente": c[0],
                "nombre": c[1],
                "telefono": c[2],
                "documento": c[3]
            })
    except Exception as e:
        print(f"Error al obtener clientes: {e}")
        clientes_lista = []

    return render_template("clientes.html", clientes=clientes_lista)


@app.route("/proveedores.html")
@solo_admin
def proveedores():
    try:
        conexion = obtener_conexion()
        cursor = conexion.cursor()
        cursor.execute("SELECT id_proveedor, razon_social, telefono, direccion FROM PROVEEDOR ORDER BY id_proveedor")
        proveedores_raw = cursor.fetchall()
        cursor.close()
        conexion.close()

        proveedores_lista = []
        for p in proveedores_raw:
            proveedores_lista.append({
                "id_proveedor": p[0],
                "razon_social": p[1],
                "telefono": p[2],
                "direccion": p[3]
            })
    except Exception as e:
        print(f"Error al obtener proveedores: {e}")
        proveedores_lista = []

    return render_template("proveedores.html", proveedores=proveedores_lista)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True)
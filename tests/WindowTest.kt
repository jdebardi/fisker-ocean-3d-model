import ocean.twin.*
import kotlin.math.abs
class WindowSink: WindowSceneSink {
    val weights=mutableMapOf<String,Float>()
    override fun morphWeight(pane:String,target:String,weight:Float) { check(target=="Window_Stow");weights[pane]=weight }
    val translations=mutableMapOf<String,List<Float>>()
    override fun rotationOffset(node:String,axisX:Float,axisY:Float,axisZ:Float,radians:Float) { error("window controller must not rotate frames") }
    override fun translationOffset(node:String,x:Float,y:Float,z:Float) { translations[node]=listOf(x,y,z) }
}
fun main() {
    val sink=WindowSink();val controller=VehicleWindowController(sink)
    controller.update(WindowState(frontLeft=1f,quarterRight=.5f,tailgate=1f),0f,true)
    check(sink.translations.size==7);check(sink.weights.size==7);check(sink.weights["Glass_Window_FL"]==1f);check(sink.weights["Glass_Quarter_R"]==.5f)
    check(sink.translations["Slide_Window_FL"]!![1]<-.4f)
    check(sink.translations["Slide_Window_FR"]==listOf(0f,0f,0f))
    check(sink.translations["Slide_Window_Quarter_R"]!![1] in -.12f..-.10f)
    check(sink.translations["Slide_Window_Tailgate"]!![2]<0f)
    val closed=sink.translations["Slide_Window_FL"]!!.toList()
    controller.update(WindowState(frontLeft=1f),0f,true)
    check(sink.translations["Slide_Window_FL"]==closed) // absolute, no accumulated drift
    controller.update(WindowState(frontLeft=Float.NaN,tailgate=Float.POSITIVE_INFINITY),Float.NaN,true)
    check(sink.translations.values.all{it.all{v->v.isFinite()&&abs(v)<.000001f}})
    controller.update(WindowState(frontRight=2f,rearLeft=-1f),.05f,true)
    check(sink.translations["Slide_Window_FR"]!![1]<-.4f)
    check(sink.translations["Slide_Window_RL"]==listOf(0f,0f,0f))
    controller.update(WindowState(),.05f)
    check(sink.translations["Slide_Window_FR"]!![1] in -.44f..0f)
    controller.update(WindowState(),0f,true)
    check(sink.translations.values.all{it.all{v->abs(v)<.000001f}})
    println("PASS independent seven-window state, finite clamping, partial motion, smoothing and absolute rest reset")
}

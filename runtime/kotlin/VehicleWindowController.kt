package ocean.twin

import kotlin.math.exp

data class WindowState(
    val frontLeft: Float = 0f, val frontRight: Float = 0f,
    val rearLeft: Float = 0f, val rearRight: Float = 0f,
    val quarterLeft: Float = 0f, val quarterRight: Float = 0f,
    val tailgate: Float = 0f
)
/** Parent-local offsets from imported rests. Pure state visualisation, no vehicle commands. */
interface WindowSceneSink: OpeningSceneSink {
    /** Standard glTF morph target; set weight on every primitive of this pane. */
    fun morphWeight(pane: String, target: String, weight: Float)
}
class VehicleWindowController(private val sink: WindowSceneSink) {
    private val values = FloatArray(7)
    private val panes = arrayOf("Glass_Window_FL", "Glass_Window_FR", "Glass_Window_RL", "Glass_Window_RR", "Glass_Quarter_L", "Glass_Quarter_R", "Glass_Tailgate")
    private val names = arrayOf("FL", "FR", "RL", "RR", "Quarter_L", "Quarter_R", "Tailgate")
    // glTF metres, exactly matching model-contract.json windows.panes.
    private val travel = arrayOf(
        floatArrayOf(0.007685327f,-0.438063622f,-0.000000000f),
        floatArrayOf(-0.007685327f,-0.438063622f,-0.000000000f),
        floatArrayOf(0.007685327f,-0.391951680f,-0.000000000f),
        floatArrayOf(-0.007685327f,-0.391951680f,-0.000000000f),
        floatArrayOf(0.007685327f,-0.222874478f,-0.000000000f),
        floatArrayOf(-0.007685327f,-0.222874478f,-0.000000000f),
        floatArrayOf(0.000000000f,-0.315098405f,-0.053797290f)
    )
    fun update(state: WindowState, dtSeconds: Float, snap: Boolean = false) {
        val target = floatArrayOf(state.frontLeft,state.frontRight,state.rearLeft,state.rearRight,state.quarterLeft,state.quarterRight,state.tailgate)
        val dt = if (dtSeconds.isFinite()) dtSeconds.coerceIn(0f,.05f) else 0f
        val blend = if (snap) 1f else 1f-exp(-dt/.18f)
        for (i in values.indices) {
            val f = if (target[i].isFinite()) target[i].coerceIn(0f,1f) else 0f
            values[i] += (f-values[i])*blend
            sink.translationOffset("Slide_Window_${names[i]}",travel[i][0]*values[i],travel[i][1]*values[i],travel[i][2]*values[i])
            sink.morphWeight(panes[i], "Window_Stow", values[i])
        }
    }
}

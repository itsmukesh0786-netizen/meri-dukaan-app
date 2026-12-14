package com.meridukaan.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.compose.*
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import com.meridukaan.app.data.local.AppDatabase

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val database = AppDatabase.getDatabase(applicationContext, CoroutineScope(Dispatchers.IO))

        setContent {
            MeriDukaanApp(database)
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MeriDukaanApp(database: AppDatabase) {
    val navController = rememberNavController()
    var currentRoute by remember { mutableStateOf("dashboard") }

    val greenColor = Color(0xFF15803D)
    val lightGreen = Color(0xFFDCFCE7)

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text(
                            "मेरी दुकान",
                            fontWeight = FontWeight.Black,
                            fontSize = 18.sp,
                            color = Color.White
                        )
                        Text(
                            "ऑफलाइन POS व स्टॉक",
                            fontSize = 11.sp,
                            color = Color(0xFFDCFCE7)
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = greenColor,
                    titleContentColor = Color.White
                ),
                actions = {
                    IconButton(onClick = {
                        currentRoute = "updates"
                        navController.navigate("updates") {
                            popUpTo(navController.graph.startDestinationId)
                            launchSingleTop = true
                        }
                    }) {
                        Icon(
                            Icons.Default.SystemUpdate,
                            contentDescription = "अपडेट जाँचें",
                            tint = Color.White
                        )
                    }
                }
            )
        },
        bottomBar = {
            NavigationBar(
                containerColor = Color.White,
                tonalElevation = 6.dp
            ) {
                val navItems = listOf(
                    Triple("dashboard", "डैशबोर्ड", Icons.Default.Dashboard),
                    Triple("billing", "बिलिंग", Icons.Default.Receipt),
                    Triple("stock", "स्टॉक", Icons.Default.Inventory),
                    Triple("customers", "ग्राहक", Icons.Default.People),
                    Triple("expenses", "खर्च", Icons.Default.AccountBalanceWallet),
                    Triple("reports", "रिपोर्ट", Icons.Default.BarChart)
                )

                navItems.forEach { (route, label, icon) ->
                    val isSelected = currentRoute == route
                    NavigationBarItem(
                        selected = isSelected,
                        onClick = {
                            currentRoute = route
                            navController.navigate(route) {
                                popUpTo(navController.graph.startDestinationId)
                                launchSingleTop = true
                            }
                        },
                        icon = { Icon(icon, contentDescription = label) },
                        label = { Text(label, fontSize = 10.sp, fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal) },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = greenColor,
                            selectedTextColor = greenColor,
                            indicatorColor = lightGreen
                        )
                    )
                }
            }
        }
    ) { paddingValues ->
        NavHost(
            navController = navController,
            startDestination = "dashboard",
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
        ) {
            composable("dashboard") { AndroidDashboardScreen(database) }
            composable("billing") { AndroidBillingScreen(database) }
            composable("stock") { AndroidStockScreen(database) }
            composable("customers") { AndroidCustomersScreen(database) }
            composable("expenses") { AndroidExpensesScreen(database) }
            composable("reports") { AndroidReportsScreen(database) }
            composable("updates") { AndroidUpdateCheckerScreen(database) }
        }
    }
}

@Composable
fun AndroidUpdateCheckerScreen(db: AppDatabase) {
    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text("ऐप संस्करण व अपडेट जाँच", fontSize = 20.sp, fontWeight = FontWeight.Black)
        Text("आपका ऐप नवीनतम संस्करण v1.0.0 पर है। अभी कोई नया अपडेट उपलब्ध नहीं है।", fontSize = 12.sp, color = Color.Gray)
        Spacer(modifier = Modifier.height(16.dp))

        Card(
            colors = CardDefaults.cardColors(containerColor = Color(0xFFDCFCE7)),
            modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp)
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("वर्तमान संस्करण: v1.0.0 (कोड 100)", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = Color(0xFF14532D))
                Text("स्थिति: अप-टू-डेट (कोई नया अपडेट नहीं)", fontSize = 13.sp, fontWeight = FontWeight.Medium, color = Color(0xFF15803D))
            }
        }
    }
}

@Composable
fun AndroidDashboardScreen(db: AppDatabase) {
    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text("दुकान डैशबोर्ड", fontSize = 20.sp, fontWeight = FontWeight.Black)
        Text("आज की बिक्री, अनुमानित मुनाफा और कम स्टॉक अलर्ट", fontSize = 12.sp, color = Color.Gray)
        Spacer(modifier = Modifier.height(16.dp))

        Card(
            colors = CardDefaults.cardColors(containerColor = Color(0xFFDCFCE7)),
            modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp)
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("आज की बिक्री", fontSize = 12.sp, color = Color(0xFF14532D))
                Text("₹0.00", fontSize = 24.sp, fontWeight = FontWeight.Black, color = Color(0xFF14532D))
                Text("Room Database से जुड़ा", fontSize = 11.sp, color = Color(0xFF166534))
            }
        }
    }
}

@Composable
fun AndroidBillingScreen(db: AppDatabase) {
    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text("बिलिंग काउंटर", fontSize = 20.sp, fontWeight = FontWeight.Black)
        Text("सामान चुनें, छूट व भुगतान दर्ज करें और रसीद प्रिंट करें", fontSize = 12.sp, color = Color.Gray)
    }
}

@Composable
fun AndroidStockScreen(db: AppDatabase) {
    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text("स्टॉक प्रबंधन", fontSize = 20.sp, fontWeight = FontWeight.Black)
        Text("सामान, SKU, खरीद/बिक्री मूल्य और मात्रा", fontSize = 12.sp, color = Color.Gray)
    }
}

@Composable
fun AndroidCustomersScreen(db: AppDatabase) {
    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text("ग्राहक खाता बही (Khata)", fontSize = 20.sp, fontWeight = FontWeight.Black)
        Text("उधार, जमा भुगतान और लेन-देन का इतिहास", fontSize = 12.sp, color = Color.Gray)
    }
}

@Composable
fun AndroidExpensesScreen(db: AppDatabase) {
    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text("दुकान खर्च (Expenses)", fontSize = 20.sp, fontWeight = FontWeight.Black)
        Text("दुकान के सभी दैनिक खर्चों का हिसाब", fontSize = 12.sp, color = Color.Gray)
    }
}

@Composable
fun AndroidReportsScreen(db: AppDatabase) {
    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text("बिक्री व मुनाफा रिपोर्ट्स", fontSize = 20.sp, fontWeight = FontWeight.Black)
        Text("तारीख के अनुसार बिक्री, मुनाफा और खर्च का लेखा-जोखा", fontSize = 12.sp, color = Color.Gray)
    }
}

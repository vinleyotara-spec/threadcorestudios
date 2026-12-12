/**
 * Word lists used to pick a person's name out of a contact saved with notes
 * ("Isuzu Wamale Thomas Kitengela", "George Kariuki NCBA Westlands").
 * All lower case. Built from common Kenyan and international names, Kenyan
 * places, and the business words people type into saved contact names.
 * Add words here if a greeting picks the wrong one.
 */

const words = (s: string) => new Set(s.trim().split(/\s+/));

/** Given (first) names: preferred for the greeting. */
export const GIVEN_NAMES = words(`
mercy lawrence anita damaris alphonse angel belinda chrispus cleophas daisy edith wilfred chrispine laban maxwell rafael robinson rogers serah solomon linus miriam mirriam sophia vicky violet
abbas abdullah abigael aggrey beryl brendah caren christabel claire clement georgina josphine keziah teresia earl edger emanuel euphemia eva fiona godwin gordon harriet hilda isack aloyce bramwel
dalmas dancun edgar harold hezron johnstone josephat kepha lillian mose mustafa naftal naftali nimrod noel peterson philemon phillip raymond rodney roland roselyne saidi sara stellah timon tonny
warren wycliff wyclif wyckliffe jasmine jemimah jessica joram julie lameck lena lorraine loyce malachi margret marie melvin michelle millicent milly mitchell monicah nahashon nicole omar phoebe
rashid robby sasha seline shirley stephanie tabby tasha teddy tomas valarie velma verah veronicah whitney wilberforce yunice abiud aileen alicia annabelle annet antonette bella benta bibiana
brigid carl carolina carolyn cate chelsea claudia daphine loise ziporah clyde concepta consolata curtis danielle daphne debbie derick desmond didmus eddie elsie erin evelyne everlyne fanuel
farouk fidel francisco gedion getrude gibson halima hashim hawa hezbon hulda hussein ida imelda iris isabella israel protus ambrose bedan calleb cyprian daudi elisha esau evance evanson
gerishon hamisi hezekiah ignatius ishmael jael jairus jasper jonah justine lewis lilly linnet meshak misheck morgan muhammad naboth nashon phelix polycarp sospeter tobias vitalis wellington
zacharia zachary jamila japhet jefferson jennifer johannes keith khadija lamech laurence lily lisa lydiah mable magdalen micah milcah mildred molly mona neema noah olive prudence rael rajab
risper sabrina salome samira scott sean silvia simion spencer sydney sylvester tracy veronica viola yahya yassin zainab zara zuena mohammad murtaza nixon ricky randy
gatwiri wanjeri wahu waithera wachuka kendi mukami mwikali gacheri wangare
cess zach winfrida shamim tamara zahra vera vane philis pollet quinter ruby yusuf weldon marshack geoffry felister delvine conciliah coroline doborah dorris gesare bright favour june
liz keylyn julister janepher lenzah marlion venic vaustine yvannna chela arran ayabee cindystacy dancan dick issa hosea reynold reynolds jama abdihakim abdiwali abdulkhaliq billal jeilan
osman shariff kunal kush minneh miracle baraka stan zian polly cloy nimoh symeker
aaron abby abdi abdul abdullahi abel abigail abraham ada adam adrian agatha agnes ahmed aisha alan albert alex alexander alexis alfred ali alice alfayo allan allen alphonce alvin amina amos andrew angela angeline ann anna anne annette annie anthony antony arnold arthur asha ashley augustine austin ayub
barack barnabas bartholomew beatrice becky ben benard benedict benjamin benson bernard beth bethany betty beverly bildad billy bonface boniface boaz bob brenda brian bridget brighton caleb calvin calvince carol carole caroline caro carolyne catherine cathy cecilia cedric celestine charity charles charlotte chris christine christopher cindy clara clare cliff clifford clinton collins conrad cornelius cosmas cynthia cyrus
dan daniel daniella danson david davis deborah debra denis dennis denno derrick diana dickson dominic dominique donald dorcas doreen dorine douglas duncan dunstan dorothy
edna edward edwin eileen elias elijah eliud elizabeth ellen elvis emily emma emmanuel emmy enock eric erick ernest erastus esther eugene eunice evans eve evelyn ezekiel ezra expery
faith felix ferdinand festus fidelis flora florence frank francis fred fredrick fridah fridha gabriel geoffrey geofrey george gerald gideon gilbert gladys glory gloria godfrey grace gregory hannah harrison haron harun hassan hellen helen henry hesbon hillary humphrey
ibrahim ian irene isaac isaack isaiah ismail ivy jack jackie jackline jackson jacky jacob jacqueline james jamal jane janet janice jannet japheth jared jason jeff jeffrey jemima jeremiah jeremy jerry jesse jim jimmy joan joash job joe joel john johnson jonathan jose joseph josephine josh joshua josiah josphat joy joyce judith judy julia julian juliet julius junior justin justus
kate kelvin ken kenneth kennedy kevin kevo kim kimberly kingsley lazarus leah lenny leonard lilian linda linet lucas lucy luke lydia lydhia lynn lorna
magdalene maggie margaret maria mariam marion mark martha martin mary maryann maryanne mathew matthew maureen maurice max meshack michael mike milka mitchelle mohamed mohammed mohamud monica morris moses musa nancy naomi nathan nehemiah nelly nelson newton nicholas nick nickson norah norman
obadiah obed onesmus oscar pamela pascal patience patricia patrick paul pauline peninah peris peter philip phyllis pius priscilla purity rachael rachel raphael ray rebecca regina reuben rhoda richard rita robert rodgers roy ronald rose rosemary ruth ryan
sabina salim sally sam samson samuel samwel sammy sandra sarah seth sharon sheila shem shadrack shiro silas simon sophie stacy stanley stella stephen steve steven susan sylvia
tabitha teresa terry thomas timothy titus tom tony trizah valentine vanessa victor victoria vincent virginia vivian walter wendy wesley william willy wilson winnie winny wycliffe yvonne zablon zakayo zipporah
akinyi atieno achieng adhiambo anyango awuor auma aoko akoth apiyo nyambura njeri wanjiru wanjiku wambui wairimu wangui njoki muthoni wanja waithira nyokabi mumbi wangari moraa kwamboka kerubo nyaboke kemunto bochere mwende ndanu mueni ndinda mutheu kanini nduku chebet cherono jepkoech jeruto chepkoech jebet jelagat wamboi naliaka nekesa nasimiyu ndunge mbithe syombua kawira gakii makena nkatha karimi
kibet kiprono kipchirchir kiprop kipkemboi kipkorir cheruiyot kiptoo kiprotich kipruto kiplagat kiplangat kemboi wuod
`);

/** Common Kenyan surnames: used when no given name is found ("Maina Isuzu Dealer" -> Maina). */
export const SURNAMES = words(`
mwangi kamau kariuki njoroge otieno ochieng odhiambo onyango ouma owino okello omondi kimani maina njuguna mutua mbugua momanyi nyakundi chege waweru gitonga macharia karanja wachira juma mwaura mogaka makori kiarie mwaniki gitau muiruri mburu njeru rono mutinda mwai nganga ng'ang'a muturi okoth kuria ngugi kinyua opiyo wafula ogutu njagi mureithi mungai waithaka mutuku muchiri mugo njiru owiti githu kyalo okumu mbuvi mutegi wahome githinji ngetich ruto wekesa murimi keter wainaina simiyu mutai ndegwa njenga masinde okari mathenge musembi wanjohi omollo mwanzia ombasa ombaso musau okeyo kirimi musyoki wambua wasonga muriuki nduati mokaya kinyanjui musyoka onyancha osoro nyabuto omweri kioko orina chacha odhumo onkundi mokua nyamweya ondieki korir koech rotich langat kirui bett sang limo ireri muriithi kiplagat mutiso mutunga kilonzo nzioka wambugu gachanja kinuthia gathogo wekesa barasa wanyama wafula makokha okwemba oduor onyancha nyamongo ombati atuti abuga nyang'au nyangau ongeri ondari omari omwenga ogeto ochieng omolo obura ojwang ouko owuor rotich kosgei kiprop chelimo too sigei tanui biwott tarus kibor kemei sitienei lagat bii cherop
`);

/** Kenyan (and a few foreign) places, estates and roads. Never used as a greeting. */
export const PLACES = words(`
lari nyangusu keumbu bamburi lamu pumwani mirema tononoka asembo nyalenda kapsaret kenyenya jacaranda jamhuri riverroad kajiaado lodwa mandere songea
cyprus michigan ohio vietnam japanese hangzou sierra maasai masai jaluo omogusii
nairobi nrb mombasa msa kisumu ksm nakuru naks eldoret kisii migori thika narok bondo ngong meru kitale molo rongai kericho homabay homa naivasha nyamira ruiru utawala kitengela kiambu kitui bungoma bomet eastleigh kakamega githurai nyeri busia emali machakos mutomo nanyuki marurui westlands embu mbale kimana kahawa baringo rongo kayole soit embakasi siaya loitokitok oloitokitok oloitoktok malindi juja vihiga nyahururu murang'a muranga maua kikuyu marakwet baricho buruburu kajiado matuu gikomba narumoro narumoru nanyuki ruaka kangundo litein suneka oyugis mountainview kichinjio njoro umoja wote muthurwa kendubay keroka limuru mandera kabete mwea mwingi kilimani transmara kamakis lungalunga kasarani donholm syokimau kiserian kirinyaga voi olkalao katito garissa nyandarua roysambu ruai ogembo kilgoris gilgil namanga lolwe marsabit kangemi lodwar eldama ravine kilifi elgeiyo isiolo mahiu maai mlolongo upperhill athi kapsabet maralal sondu moyale wajir kisaju bahati thome kibera turkana kapenguria nyamache gatundu keumbu kabarnet kawangware jogoo sirare marikiti githunguri lugulu butere kapsowar iten nandi keya bypass langata lang'ata ngara pangani kariobangi dandora mukuru mwiki kamulu joska malaa tala zimmerman kahawa wangige sagana kiandutu thoka isinya kitengela ongata kiserian karen kileleshwa lavington parklands south kilimani ngumo madaraka nyayo komarock kariobangi riruta dagoretti kawangware uthiru kinoo kiambu banana ruaka kikuyu wangige gachie githiga kiamumbi kenol makuyu maragua sabasaba kangema othaya karatina mukurwe-ini mukurweini nyeri chuka chogoria marimanti meru isiolo timau nanyuki naromoru narok kilgoris lolgorian awendo rongo kehancha kuria isebania sirare migori uriri ndhiwa mbita sindo magunga kendu oyugis kosele kadongo sotik bomet litein kapkatet londiani kipkelion fort ternan muhoroni chemelil awasi ahero kisian maseno luanda mbale chavakali kakamega malava webuye kimilili bungoma chwele malakisi busia funyula port victoria bumala mumias butere khwisero kitale endebess kapenguria makutano eldoret turbo burnt forest moiben iten kapsabet nandi hills mosoriot chepterit kabarnet marigat mogotio eldama ravine maji mazuri molo njoro elburgon mau narok gilgil naivasha mai mahiu kijabe kinangop ol kalou engineer nyahururu rumuruti ndaragwa
mombasa likoni changamwe mtwapa kilifi malindi watamu mariakani kwale ukunda diani msambweni lunga voi taveta wundanyi mwatate kibwezi makindu emali sultan hamud mtito andei kajiado kitengela isinya ngong kiserian namanga loitokitok kimana oloitokitok illasit ilacit
kenya africa uganda tanzania dar kampala china dubai uae london uk usa australia india canada
`);

/**
 * Business, role and other general words: never used as a greeting.
 * Includes banks, vehicle models, job titles and shop words.
 */
export const TERMS = words(`
chief brand breakdown cadet chemist golden great seller kings king second study prestige evaluator elder automobile agro best blackz blender blue boomerang bricks call chairman chef classic
cornerstone condensor documents docter dokta daktari elections embassy expedition fab fast fire floor food ford mission forexxx cocoforex fortnox chairs outering inquiry personal promotions
headphones holiday ideal impatient speed schools bakery come field com magistrate majestic mjengo plumbing roads spider wonders magari matrex jamco quickmart orbit nokia sony volkswagen
kubota rentokil reflector piston plumber printan branding printer primary headquarters preparatory facility concrete nyumba nyumbanyumba birth certificate drawer monitors motorbike
motorfit mountain number shopping nurse offset phones pics promo purple push raising revival right rolling salad scope single borehole skaters solder spa sparts specialized stainless
steward solution techno word team track factory trousers world trump trustee tunda guy abroad unknown urgent viatu who installer butcher yellow yoga shortcut juicer jumbo luxury lioness
woman lecturer magic mambo sure silver urbanwheels nextwheels zhongxing gloryfin hemco denco sedco nelco netcore jometech bustech agetech stepharm spectralock pestgone mofarms mofart
citonic hydroniv kenrover banbros desbro benways boflos atlas aspira arysta axio aslequin mitambo maskani sawa ndugu kaka mboch mamafua nguo nyuzi maembe chai mash gumi guru sted dnix
ocp tcl sbm bbb grc cifa daic mibs kiskids zetech zukuzuku thriftedbybree joyjoykit tawasal greencourt jomat ceceworld popoali quorum reform barbella glamorous amigo amor capepecy
kasneb konica dollarprinter nugabest shanty ones terminals eld din nai nor nei siz level landmawe dormans
ancle antie ass director coach cpa ocpd doctor executive crack landlord mtaalam cuzo brother african springs plate trade house tours safaris collection electronics irrigation pump service
coca cola distributer auctioneer coffee artist glass women chem hunters binary travel
driver drivers road rd ryce simba coop co-op bank banks stanbic ncba equity hardware tracking tracker ltd limited manager frr dmax nqr fsr fvr fx npr cfao kci ktts body insurance corp school agency absa airtel builders builder jubilee motors from mechanic mech kcb auto west east north case embroidery and enterprises enterprise sacco garage customer customers branch movers family eng agent agents finance forex takataka house bro bike asset plaza river dtb howo owner parts canter hq spares toyota solutions shoes hill imara gas transport service services rider riders seater highlands hr safaris millers soldier caretaker engineering construction bus city tmd centre center furniture mall credit area agencies contractors contractor fn amka logistics investment investments uni university college viazi group officer car cars junction pickup boss steel upper lower industrial lady dealer dealers ntsa maji tours tractors tractor watchman hand lead leads gm garden technician health pga man sugar cyber workshop county head office engineer friend distillers jom brother sister general corporation pdi inka printing printers print water agrho international vision bm operator alpha timber estate regional paints paint cube mku trucks truck lorry distributors unaitas director broker acmg town procurement bodytech market industries wife husband hubby hire kobil assurance crb reinsurance teacher probox shop store fi hospital clinic slt security maize airport travel intra national avenue company referral referrer supplies supplier rangi avocado askari ventures agrovet epz cement kbl design the unique oilfield wifi zuku quotes quote quotation cuzo kesra naks sichey mar of in at for new old big small mama baba uncle aunt auntie aunty cousin cuz son daughter mum mom dad sis
safaricom mpesa m-pesa telkom kplc nhif nssf kra sha ecitizen huduma police dci jkuat uon moi ku mku egerton kemu strathmore kca daystar kenyatta nation standard citizen
isuzu fuso tata hino scania mitsubishi nissan mercedes benz volvo dongfeng faw sinotruk shacman ud iveco man renault foton jac
client clients accounts account acc online care support sales admin reception info procurement fleet fleets tipper trailer prime mover bodywork welding tyres tyre tires battery batteries oil lubricants fuel petrol station stage matatu sacco boda tuktuk nduthi taxi uber bolt little cab cabs
`);

export const districts = [
  'Abşeron','Ağcabədi','Ağdam','Ağdaş','Ağdərə','Ağstafa','Ağsu','Astara','Babək','Balakən','Beyləqan','Bərdə','Biləsuvar','Cəbrayıl','Cəlilabad','Culfa','Daşkəsən','Füzuli','Gədəbəy','Goranboy','Göyçay','Göygöl','Hacıqabul','İmişli','İsmayıllı','Kəlbəcər','Kəngərli','Kürdəmir','Laçın','Lerik','Lənkəran','Masallı','Neftçala','Oğuz','Ordubad','Qax','Qazax','Qəbələ','Qobustan','Quba','Qubadlı','Qusar','Saatlı','Sabirabad','Sədərək','Salyan','Samux','Şabran','Şahbuz','Şəmkir','Şərur','Şuşa','Siyəzən','Tərtər','Tovuz','Ucar','Xaçmaz','Xızı','Xocalı','Xocavənd','Yardımlı','Yevlax','Zaqatala','Zəngilan','Zərdab'
];

export const cities = ['Bakı','Gəncə','Mingəçevir','Naftalan','Naxçıvan','Şəki','Şirvan','Sumqayıt','Xankəndi'];

export const bakuDistricts = [
  'Binəqədi','Qaradağ','Nizami','Nərimanov','Nəsimi','Pirallahı','Sabunçu','Səbail','Suraxanı','Xətai','Xəzər','Yasamal'
].filter((value, index, all) => all.indexOf(value) === index);

export const amenityGroups = [
  { title: 'Su və istirahət', items: ['Hovuz','Qızdırılan hovuz','Qapalı hovuz','Açıq hovuz','Cakuzi','Sauna','Çimərlik yaxınlığı','Çay və ya göl kənarı'] },
  { title: 'Rahatlıq', items: ['Wi-Fi','Kondisioner','İstilik sistemi','Şömine','Mətbəx','Paltaryuyan','Qabyuyan','Televizor'] },
  { title: 'Həyət və nəqliyyat', items: ['Pulsuz parkinq','Manqal/Samovar','Terras və ya balkon','Bağ','Elektrik avtomobili üçün şarj'] },
  { title: 'Qonaqlar üçün', items: ['Ailələr üçün','Uşaqlar üçün uyğundur','Ev heyvanlarına icazə','Səhər yeməyi','Əlçatan giriş'] }
];

export const amenities = amenityGroups.flatMap(group => group.items);
